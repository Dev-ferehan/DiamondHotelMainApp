import { useEffect, useMemo, useState } from "react";
import styles from "./inventory.module.css";
import {
  deleteInventoryItem,
  getInventoryItems,
  requestInventoryReorder,
  saveInventoryItem,
} from "../../../services/Operations.service.js";
import { useAuth } from "../../../auth/AuthContext.jsx";

const emptyForm = {
  name: "",
  category: "",
  stock: "0",
  reorder: "1",
  image: "",
  unitPrice: "",
  supplier: "",
};

function Inventory() {
  const { role } = useAuth();
  const isAdmin = role === "admin";
  const [items, setItems] = useState([]);
  const [selectedItems, setSelectedItems] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [sortBy, setSortBy] = useState("newest");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [editingItem, setEditingItem] = useState(null);
  const [formData, setFormData] = useState(emptyForm);

  const loadItems = async () => {
    try {
      const result = await getInventoryItems();
      setError("");
      setItems(Array.isArray(result) ? result : []);
      setSelectedItems([]);
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          "Inventory could not be loaded.",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    getInventoryItems()
      .then((result) => {
        if (!active) return;
        setItems(Array.isArray(result) ? result : []);
        setError("");
      })
      .catch((requestError) => {
        if (active) {
          setError(
            requestError.response?.data?.message ||
              "Inventory could not be loaded.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const categories = [
    ...new Set(items.map((item) => item.category).filter(Boolean)),
  ].sort();
  const visibleItems = useMemo(() => {
    const filtered = items.filter((item) => {
      const matchesSearch =
        `${item.name} ${item.category} ${item.supplier || ""}`
          .toLowerCase()
          .includes(searchTerm.toLowerCase());
      return (
        matchesSearch && (!categoryFilter || item.category === categoryFilter)
      );
    });
    if (sortBy === "name")
      return [...filtered].sort((a, b) => a.name.localeCompare(b.name));
    if (sortBy === "stock")
      return [...filtered].sort((a, b) => a.stock - b.stock);
    return filtered;
  }, [items, searchTerm, categoryFilter, sortBy]);

  const toggleItem = (itemId) => {
    setSelectedItems((previous) =>
      previous.includes(itemId) ?
        previous.filter((id) => id !== itemId)
      : [...previous, itemId],
    );
  };

  const toggleVisibleItems = () => {
    const visibleIds = visibleItems.map((item) => item.id);
    const allSelected =
      visibleIds.length > 0 &&
      visibleIds.every((id) => selectedItems.includes(id));
    setSelectedItems((previous) =>
      allSelected ?
        previous.filter((id) => !visibleIds.includes(id))
      : [...new Set([...previous, ...visibleIds])],
    );
  };

  const openCreate = () => {
    setEditingItem(null);
    setFormData(emptyForm);
    setMessage("");
  };

  const openEdit = (item) => {
    setEditingItem(item);
    setFormData({
      name: item.name || "",
      category: item.category || "",
      stock: String(item.stock ?? 0),
      reorder: String(item.reorder ?? 1),
      image: item.image || "",
      unitPrice: item.unitPrice || "",
      supplier: item.supplier || "",
    });
    setMessage("");
  };

  const handleSave = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const result = await saveInventoryItem(editingItem?.id, formData);
      setMessage(result.message);
      document.getElementById("inventory-item-modal")?.classList.remove("show");
      document.body.classList.remove("modal-open");
      document.querySelector(".modal-backdrop")?.remove();
      await loadItems();
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          "Inventory item could not be saved.",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (itemIds) => {
    setError("");
    try {
      await Promise.all(itemIds.map((itemId) => deleteInventoryItem(itemId)));
      setMessage(
        itemIds.length === 1 ?
          "Inventory item deleted."
        : "Selected items deleted.",
      );
      await loadItems();
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          "Inventory item could not be deleted.",
      );
    }
  };

  const handleReorder = async (item) => {
    setError("");
    try {
      const result = await requestInventoryReorder(
        item.id,
        Math.max(1, Number(item.reorder) || 1),
      );
      setMessage(result.message);
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          "Reorder could not be requested.",
      );
    }
  };

  const getStatusBadgeClass = (status) => {
    if (status === "Available") return styles.badgeAvailable;
    if (status === "Low") return styles.badgeLow;
    if (status === "Out of Stock") return styles.badgeOutOfStock;
    return "";
  };

  return (
    <div className={styles.mainContent}>
      <div className="d-flex flex-column flex-sm-row justify-content-between align-items-stretch align-items-sm-center mb-4 gap-3">
        <h1 className="admin-page-title">Inventory</h1>
      </div>

      {(error || message) && (
        <div
          className={`alert ${error ? "alert-danger" : "alert-success"}`}
          role={error ? "alert" : "status"}
        >
          {error || message}
        </div>
      )}

      <section className={styles.cardCustom}>
        <div className="d-flex flex-column flex-xl-row justify-content-between align-items-stretch align-items-xl-center mb-4 gap-3">
          <input
            type="search"
            className={`form-control ${styles.searchInput}`}
            style={{ maxWidth: 300 }}
            placeholder="Search item, category, supplier"
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            aria-label="Search inventory"
          />
          <div className="d-flex flex-column flex-sm-row align-items-stretch gap-2">
            <select
              className="form-select"
              value={categoryFilter}
              onChange={(event) => setCategoryFilter(event.target.value)}
              aria-label="Filter by category"
            >
              <option value="">All categories</option>
              {categories.map((category) => (
                <option key={category}>{category}</option>
              ))}
            </select>
            <select
              className="form-select"
              value={sortBy}
              onChange={(event) => setSortBy(event.target.value)}
              aria-label="Sort inventory"
            >
              <option value="newest">Recently updated</option>
              <option value="name">Name</option>
              <option value="stock">Lowest stock</option>
            </select>
            {isAdmin && selectedItems.length > 0 && (
              <button
                type="button"
                className="btn btn-outline-danger"
                onClick={() => handleDelete(selectedItems)}
              >
                Delete selected ({selectedItems.length})
              </button>
            )}
            {isAdmin && (
              <button
                type="button"
                className={`btn ${styles.btnAddItem}`}
                data-bs-toggle="modal"
                data-bs-target="#inventory-item-modal"
                onClick={openCreate}
              >
                <i className="bi bi-plus-lg me-1" aria-hidden="true"></i> Add
                Item
              </button>
            )}
          </div>
        </div>

        <div className="table-responsive">
          <table
            className={`table table-hover align-middle admin-table ${styles.table}`}
          >
            <thead>
              <tr>
                {isAdmin && (
                  <th style={{ width: 40 }}>
                    <input
                      className={`form-check-input ${styles.checkboxCustom}`}
                      type="checkbox"
                      checked={
                        visibleItems.length > 0 &&
                        visibleItems.every((item) =>
                          selectedItems.includes(item.id),
                        )
                      }
                      onChange={toggleVisibleItems}
                      aria-label="Select visible inventory items"
                    />
                  </th>
                )}
                <th>Item</th>
                <th>Category</th>
                <th>Availability</th>
                <th>Stock</th>
                <th>Reorder quantity</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {visibleItems.map((item) => (
                <tr key={item.id}>
                  {isAdmin && (
                    <td>
                      <input
                        className={`form-check-input ${styles.checkboxCustom}`}
                        type="checkbox"
                        checked={selectedItems.includes(item.id)}
                        onChange={() => toggleItem(item.id)}
                        aria-label={`Select ${item.name}`}
                      />
                    </td>
                  )}
                  <td>
                    <div className="d-flex align-items-center gap-2">
                      {item.image && (
                        <img
                          src={item.image}
                          className={styles.itemThumbnail}
                          alt=""
                        />
                      )}
                      <span className="fw-bold">{item.name}</span>
                    </div>
                  </td>
                  <td className="text-muted">{item.category}</td>
                  <td>
                    <span
                      className={`${styles.badgeStatusPill} ${getStatusBadgeClass(item.status)}`}
                    >
                      {item.status}
                    </span>
                  </td>
                  <td className="fw-bold">{item.stock}</td>
                  <td className="text-muted">{item.reorder}</td>
                  <td>
                    <div className="d-flex gap-2">
                      {isAdmin && (
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-secondary"
                          data-bs-toggle="modal"
                          data-bs-target="#inventory-item-modal"
                          onClick={() => openEdit(item)}
                        >
                          Edit
                        </button>
                      )}
                      {isAdmin && (
                        <button
                          type="button"
                          className={`btn btn-sm ${styles.btnReorder}`}
                          onClick={() => handleReorder(item)}
                        >
                          Reorder
                        </button>
                      )}
                      {isAdmin && (
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-danger"
                          onClick={() => handleDelete([item.id])}
                          aria-label={`Delete ${item.name}`}
                        >
                          <i className="bi bi-trash" aria-hidden="true"></i>
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {!loading && visibleItems.length === 0 && (
                <tr>
                  <td
                    colSpan={isAdmin ? 7 : 6}
                    className="text-center text-muted py-4"
                  >
                    No inventory items found.
                  </td>
                </tr>
              )}
              {loading && (
                <tr>
                  <td
                    colSpan={isAdmin ? 7 : 6}
                    className="text-center text-muted py-4"
                  >
                    Loading inventory...
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="text-muted small">
          Showing {visibleItems.length} of {items.length} items
        </div>
      </section>

      {isAdmin && (
        <div
          className={`modal fade ${styles.inventoryModal}`}
          id="inventory-item-modal"
          tabIndex="-1"
          aria-labelledby="inventory-item-title"
          aria-hidden="true"
        >
          <div className="modal-dialog modal-dialog-centered modal-fullscreen-sm-down">
            <div className="modal-content">
              <form onSubmit={handleSave}>
                <div className="modal-header">
                  <h5 className="modal-title" id="inventory-item-title">
                    {editingItem ? "Edit inventory item" : "Add inventory item"}
                  </h5>
                  <button
                    type="button"
                    className="btn-close"
                    data-bs-dismiss="modal"
                    aria-label="Close"
                  ></button>
                </div>
                <div className="modal-body">
                  <label className="form-label" htmlFor="item-name">
                    Name
                  </label>
                  <input
                    id="item-name"
                    className="form-control mb-3"
                    required
                    value={formData.name}
                    onChange={(event) =>
                      setFormData({ ...formData, name: event.target.value })
                    }
                  />
                  <label className="form-label" htmlFor="item-category">
                    Category
                  </label>
                  <input
                    id="item-category"
                    className="form-control mb-3"
                    required
                    value={formData.category}
                    onChange={(event) =>
                      setFormData({ ...formData, category: event.target.value })
                    }
                  />
                  <div className="row g-3 mb-3">
                    <div className="col-12 col-sm-6">
                      <label className="form-label" htmlFor="item-stock">
                        Stock
                      </label>
                      <input
                        id="item-stock"
                        className="form-control"
                        type="number"
                        min="0"
                        required
                        value={formData.stock}
                        onChange={(event) =>
                          setFormData({
                            ...formData,
                            stock: event.target.value,
                          })
                        }
                      />
                    </div>
                    <div className="col-12 col-sm-6">
                      <label className="form-label" htmlFor="item-reorder">
                        Reorder quantity
                      </label>
                      <input
                        id="item-reorder"
                        className="form-control"
                        type="number"
                        min="0"
                        required
                        value={formData.reorder}
                        onChange={(event) =>
                          setFormData({
                            ...formData,
                            reorder: event.target.value,
                          })
                        }
                      />
                    </div>
                  </div>
                  <label className="form-label" htmlFor="item-supplier">
                    Supplier
                  </label>
                  <input
                    id="item-supplier"
                    className="form-control mb-3"
                    value={formData.supplier}
                    onChange={(event) =>
                      setFormData({ ...formData, supplier: event.target.value })
                    }
                  />
                  <label className="form-label" htmlFor="item-image">
                    Image URL
                  </label>
                  <input
                    id="item-image"
                    className="form-control"
                    type="url"
                    value={formData.image}
                    onChange={(event) =>
                      setFormData({ ...formData, image: event.target.value })
                    }
                  />
                </div>
                <div className="modal-footer">
                  <button
                    type="button"
                    className={`btn ${styles.modalCancelButton}`}
                    data-bs-dismiss="modal"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className={`btn ${styles.modalSubmitButton}`}
                    disabled={saving}
                  >
                    {saving ? "Saving..." : "Save item"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Inventory;
