import React, { useState, useEffect } from "react";
import styles from "./addroom.module.css";
import { Link } from "react-router-dom";
import { addRoomService } from "../../../services/RoomService.js";
import { uploadImagesService } from "../../../services/Upload.service.js";

const EditRoom = ({ isOpen = true, onClose, initialData }) => {
  const [error, setErrors] = useState({});
  const [message, setMessage] = useState("");
  const [selectedImages, setSelectedImages] = useState([]);

  // ID Maps
  const featureIdMap = {
    privateBalcony: 1,
    DedicatedWorkDesk: 2,
    spaciousLayout: 3,
    CityViewOceanViewGardenView: 4,
    TerraceBalcony: 5,
  };

  const facilityIdMap = {
    wifi: 1,
    MiniFridgeMiniBar: 2,
    airConditioning: 3,
    Hairdryer: 4,
    ElectronicKeyCardLock: 5,
    DirectDialTelephone: 6,
  };

  const amenityIdMap = {
    complimentaryWater: 1,
    toiletries: 2,
    bathrobes: 3,
    LaundryDryCleaningServiceAccess: 4,
  };

  const [formData, setFormData] = useState({
    id: "",
    room_type: "Deluxe Room",
    room_type_id: 1,
    room_number: "",
    price_per_night: "",
    status: "Available",
    total_rooms: "1",
    size_m2: "",
    bed_type: "king",
    max_guests: 1,
    title: "",
    short_description: "",
    full_description: "",
    images: [],
    feature_ids: [],
    facility_ids: [],
    amenity_ids: [],
    features: {
      privateBalcony: false,
      DedicatedWorkDesk: false,
      spaciousLayout: false,
      CityViewOceanViewGardenView: false,
    },
    facilities: {
      wifi: false,
      MiniFridgeMiniBar: false,
      airConditioning: false,
      Hairdryer: false,
      ElectronicKeyCardLock: false,
      DirectDialTelephone: false,
    },
    amenities: {
      complimentaryWater: false,
      toiletries: false,
      bathrobes: false,
      LaundryDryCleaningServiceAccess: false,
    },
  });

  // ነባር ዳታ ወደ ፎርሙ መጫኛ (Populate Existing Data)
  useEffect(() => {
    if (initialData) {
      const existingFeatures = { ...formData.features };
      const existingFacilities = { ...formData.facilities };
      const existingAmenities = { ...formData.amenities };

      // Feature IDs ማስተካከያ
      if (initialData.feature_ids) {
        Object.keys(featureIdMap).forEach((key) => {
          existingFeatures[key] = initialData.feature_ids.includes(
            featureIdMap[key],
          );
        });
      }

      // Facility IDs ማስተካከያ
      if (initialData.facility_ids) {
        Object.keys(facilityIdMap).forEach((key) => {
          existingFacilities[key] = initialData.facility_ids.includes(
            facilityIdMap[key],
          );
        });
      }

      // Amenity IDs ማስተካከያ
      if (initialData.amenity_ids) {
        Object.keys(amenityIdMap).forEach((key) => {
          existingAmenities[key] = initialData.amenity_ids.includes(
            amenityIdMap[key],
          );
        });
      }

      // ነባር ምስሎችን ማዘጋጀት
      if (initialData.images && Array.isArray(initialData.images)) {
        const existingImgs = initialData.images.map((img) => ({
          file: null, // ነባር ምስል ስለሆነ file አይኖረውም
          preview: typeof img === "string" ? img : img.image_url,
          is_primary: img.is_primary || false,
        }));
        setSelectedImages(existingImgs);
      }

      setFormData({
        ...initialData,
        features: existingFeatures,
        facilities: existingFacilities,
        amenities: existingAmenities,
        feature_ids: initialData.feature_ids || [],
        facility_ids: initialData.facility_ids || [],
        amenity_ids: initialData.amenity_ids || [],
      });
    }
  }, [initialData]);

  if (!isOpen) return null;

  const handleChange = (e) => {
    const { id, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [id]: type === "checkbox" ? checked : value,
    }));

    if (error[id]) {
      setErrors((prev) => ({ ...prev, [id]: null }));
    }
  };

  const handleCheckboxChange = (category, key) => {
    setFormData((prev) => {
      const updatedCategory = {
        ...prev[category],
        [key]: !prev[category][key],
      };

      let mapObj = {};
      let idFieldName = "";

      if (category === "features") {
        mapObj = featureIdMap;
        idFieldName = "feature_ids";
      } else if (category === "facilities") {
        mapObj = facilityIdMap;
        idFieldName = "facility_ids";
      } else if (category === "amenities") {
        mapObj = amenityIdMap;
        idFieldName = "amenity_ids";
      }

      const updatedIds = Object.keys(updatedCategory)
        .filter((itemKey) => updatedCategory[itemKey])
        .map((itemKey) => mapObj[itemKey])
        .filter(Boolean);

      return {
        ...prev,
        [category]: updatedCategory,
        [idFieldName]: updatedIds,
      };
    });
  };

  const handleImageChange = (e) => {
    const files = Array.from(e.target.files);
    if (!files.length) return;

    const remainingSlots = 4 - selectedImages.length;
    const selectedFiles = files.slice(0, remainingSlots);

    const newImages = selectedFiles.map((file, index) => ({
      file: file,
      preview: URL.createObjectURL(file),
      is_primary: selectedImages.length === 0 && index === 0,
    }));

    setSelectedImages((prev) => [...prev, ...newImages]);
  };

  const handleRemoveImage = (index) => {
    setSelectedImages((prev) => {
      const imageToRemove = prev[index];
      if (imageToRemove?.file && imageToRemove?.preview) {
        URL.revokeObjectURL(imageToRemove.preview);
      }

      const updatedImages = prev.filter((_, i) => i !== index);

      if (updatedImages.length > 0) {
        updatedImages[0].is_primary = true;
        updatedImages.forEach((img, i) => {
          if (i !== 0) img.is_primary = false;
        });
      }

      return updatedImages;
    });
  };

  const validateRoomForm = (data) => {
    const errors = {};
    if (!data.room_number || String(data.room_number).trim() === "") {
      errors.room_number = "Room Number/Name is required";
    }
    if (
      !data.price_per_night ||
      isNaN(data.price_per_night) ||
      Number(data.price_per_night) <= 0
    ) {
      errors.price_per_night = "Base Price/Night must be greater than 0";
    }
    if (!data.size_m2 || isNaN(data.size_m2) || Number(data.size_m2) <= 0) {
      errors.size_m2 = "Room Size must be greater than 0";
    }
    if (!data.bed_type || data.bed_type.trim() === "") {
      errors.bed_type = "Bed Type is required";
    }
    if (
      !data.max_guests ||
      isNaN(data.max_guests) ||
      Number(data.max_guests) <= 0
    ) {
      errors.max_guests = "Number of Guests must be greater than 0";
    }
    return {
      isValid: Object.keys(errors).length === 0,
      errors,
    };
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const { isValid, errors } = validateRoomForm(formData);

    if (!isValid) {
      setErrors(errors);
      return;
    }

    try {
      let uploadedImages = [];
      const newFilesToUpload = selectedImages.filter(
        (img) => img.file !== null,
      );
      const existingImages = selectedImages.filter((img) => img.file === null);

      // አዳዲስ ምስሎች ካሉ ብቻ Upload ማድረግ
      if (newFilesToUpload.length > 0) {
        const uploadFormData = new FormData();
        newFilesToUpload.forEach((image) => {
          uploadFormData.append("images", image.file);
        });

        const uploadData = await uploadImagesService(
          uploadFormData,
          "/api/admin/upload",
        );

        const newlyUploaded = uploadData.images.map((img) => ({
          image_url: img.image_url,
          is_primary: false,
        }));

        uploadedImages = [
          ...existingImages.map((img) => ({
            image_url: img.preview,
            is_primary: img.is_primary,
          })),
          ...newlyUploaded,
        ];
      } else {
        uploadedImages = existingImages.map((img) => ({
          image_url: img.preview,
          is_primary: img.is_primary,
        }));
      }

      // ቢያንስ አንዱን Primary ማድረግ
      if (uploadedImages.length > 0) {
        uploadedImages[0].is_primary = true;
      }

      const finalRoomData = {
        ...formData,
        images: uploadedImages,
      };

      const response = await addRoomService(finalRoomData);
      setMessage(response?.message || "Room updated successfully!");
    } catch (error) {
      console.error("Error updating room:", error);
      setMessage(error.message || "Failed to update room.");
    }
  };

  return (
    <div className={styles["modal-overlay"]}>
      <div className={styles["modal-card"]}>
        <div className={styles["modal-header"]}>
          <h2>Edit Room</h2>
          <Link
            to="/room"
            type="button"
            className={styles["close-btn"]}
            onClick={onClose}
          >
            &times;
          </Link>
        </div>

        <form className={styles["modal-body"]} onSubmit={handleSubmit}>
          {/* Room Information */}
          <div className={styles["section-title"]}>Room Information</div>
          <div className={styles["form-grid"]}>
            <div className={styles["form-group"]}>
              <label htmlFor="room_type">Room Type</label>
              <select
                id="room_type"
                value={formData.room_type}
                onChange={handleChange}
              >
                <option value="Deluxe Room">Deluxe Room</option>
                <option value="Standard Room">Standard Room</option>
                <option value="Suite">Suite</option>
                <option value="Family Room">Family Room</option>
              </select>
            </div>
            <div className={styles["form-group"]}>
              <label htmlFor="price_per_night">Base Price/Night ($)</label>
              <input
                type="number"
                id="price_per_night"
                placeholder="e.g. 150.00"
                value={formData.price_per_night}
                onChange={handleChange}
              />
              {error.price_per_night && (
                <span style={{ color: "red", fontSize: "12px" }}>
                  {error.price_per_night}
                </span>
              )}
            </div>
          </div>

          <div className={styles["form-group"]}>
            <label htmlFor="room_number">Room Number/Name</label>
            <input
              required
              type="number"
              id="room_number"
              placeholder="e.g. 101"
              value={formData.room_number}
              onChange={handleChange}
            />
            {error.room_number && (
              <span style={{ color: "red", fontSize: "12px" }}>
                {error.room_number}
              </span>
            )}
          </div>

          <div className={styles["form-group"]}>
            <label>Availability</label>
            <div className={styles["toggle-container"]}>
              <select
                id="status"
                value={formData.status}
                onChange={handleChange}
              >
                <option value="Available">Available</option>
                <option value="Occupied">Occupied</option>
                <option value="Maintenance">Maintenance</option>
              </select>
            </div>

            <div className={styles["form-group"]}>
              <label htmlFor="total_rooms">Total Rooms</label>
              <input
                type="number"
                id="total_rooms"
                value={formData.total_rooms}
                onChange={handleChange}
              />
            </div>
          </div>

          {/* Details */}
          <div className={styles["section-title"]}>Details</div>
          <div className={styles["form-grid"]}>
            <div className={styles["form-group"]}>
              <label htmlFor="size_m2">Room Size (m²)</label>
              <input
                type="number"
                id="size_m2"
                placeholder="35"
                value={formData.size_m2}
                onChange={handleChange}
              />
              {error.size_m2 && (
                <span style={{ color: "red", fontSize: "12px" }}>
                  {error.size_m2}
                </span>
              )}
            </div>

            <div className={styles["form-group"]}>
              <label htmlFor="bed_type">Bed Type</label>
              <select
                id="bed_type"
                value={formData.bed_type}
                onChange={handleChange}
              >
                <option value="king">King Bed</option>
                <option value="queen">Queen Bed</option>
                <option value="twin">Twin Bed</option>
                <option value="single">Single Bed</option>
              </select>
            </div>

            <div className={styles["form-group"]}>
              <label htmlFor="max_guests">Number of Guests</label>
              <select
                id="max_guests"
                value={formData.max_guests}
                onChange={handleChange}
              >
                <option value="1">1</option>
                <option value="2">2</option>
                <option value="3">3</option>
                <option value="4">4+</option>
              </select>
            </div>

            <div className={`${styles["form-group"]} ${styles["full-width"]}`}>
              <label htmlFor="short_description">Title</label>
              <input
                type="text"
                id="short_description"
                placeholder="Enter room title..."
                value={formData.short_description}
                onChange={handleChange}
                style={{ marginBottom: "12px" }}
              />
              <label htmlFor="full_description">Description</label>
              <textarea
                id="full_description"
                placeholder="Enter full room description..."
                value={formData.full_description}
                onChange={handleChange}
              ></textarea>
            </div>
          </div>

          {/* Media Upload */}
          <div className={styles["section-title"]}>Media Upload</div>
          <div className={styles["media-upload-container"]}>
            {selectedImages.map((img, index) => (
              <div key={index} className={styles["dropzone-preview"]}>
                <img src={img.preview} alt={`Room ${index + 1}`} />
                <button
                  type="button"
                  className={styles["remove-img-btn"]}
                  onClick={() => handleRemoveImage(index)}
                >
                  &times;
                </button>
                {img.is_primary && (
                  <span className={styles["badge-primary"]}>Primary</span>
                )}
              </div>
            ))}

            {selectedImages.length < 4 && (
              <label className={styles.dropzone}>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleImageChange}
                  style={{ display: "none" }}
                />
                <span>+ Upload Photo</span>
              </label>
            )}
          </div>

          {/* Features, Facilities & Amenities */}
          <div className={styles["section-title"]}>
            Features, Facilities & Amenities
          </div>
          <div className={styles["checkbox-grid"]}>
            <div>
              <div className={styles["checkbox-column-title"]}>Features</div>
              <label className={styles["checkbox-item"]}>
                <input
                  type="checkbox"
                  checked={formData.features.DedicatedWorkDesk}
                  onChange={() =>
                    handleCheckboxChange("features", "DedicatedWorkDesk")
                  }
                />
                Dedicated work desk
              </label>
              <label className={styles["checkbox-item"]}>
                <input
                  type="checkbox"
                  checked={formData.features.spaciousLayout}
                  onChange={() =>
                    handleCheckboxChange("features", "spaciousLayout")
                  }
                />
                Spacious Layout
              </label>
              <label className={styles["checkbox-item"]}>
                <input
                  type="checkbox"
                  checked={formData.features.CityViewOceanViewGardenView}
                  onChange={() =>
                    handleCheckboxChange(
                      "features",
                      "CityViewOceanViewGardenView",
                    )
                  }
                />
                City view / Ocean view / Garden view
              </label>
              <label className={styles["checkbox-item"]}>
                <input
                  type="checkbox"
                  checked={formData.features.privateBalcony}
                  onChange={() =>
                    handleCheckboxChange("features", "privateBalcony")
                  }
                />
                Private balcony / Terrace
              </label>
            </div>

            <div>
              <div className={styles["checkbox-column-title"]}>Facilities</div>
              <label className={styles["checkbox-item"]}>
                <input
                  type="checkbox"
                  checked={formData.facilities.wifi}
                  onChange={() => handleCheckboxChange("facilities", "wifi")}
                />
                High-speed Wi-Fi
              </label>
              <label className={styles["checkbox-item"]}>
                <input
                  type="checkbox"
                  checked={formData.facilities.MiniFridgeMiniBar}
                  onChange={() =>
                    handleCheckboxChange("facilities", "MiniFridgeMiniBar")
                  }
                />
                Mini-fridge / Mini-bar
              </label>
              <label className={styles["checkbox-item"]}>
                <input
                  type="checkbox"
                  checked={formData.facilities.airConditioning}
                  onChange={() =>
                    handleCheckboxChange("facilities", "airConditioning")
                  }
                />
                Air conditioning
              </label>
              <label className={styles["checkbox-item"]}>
                <input
                  type="checkbox"
                  checked={formData.facilities.Hairdryer}
                  onChange={() =>
                    handleCheckboxChange("facilities", "Hairdryer")
                  }
                />
                Hairdryer
              </label>
            </div>

            <div>
              <div className={styles["checkbox-column-title"]}>Amenities</div>
              <label className={styles["checkbox-item"]}>
                <input
                  type="checkbox"
                  checked={formData.amenities.complimentaryWater}
                  onChange={() =>
                    handleCheckboxChange("amenities", "complimentaryWater")
                  }
                />
                Complimentary bottled water
              </label>
              <label className={styles["checkbox-item"]}>
                <input
                  type="checkbox"
                  checked={formData.amenities.toiletries}
                  onChange={() =>
                    handleCheckboxChange("amenities", "toiletries")
                  }
                />
                Luxury toiletries
              </label>
            </div>
          </div>

          {message && (
            <div style={{ color: "green", padding: "8px" }}>{message}</div>
          )}

          <div className={styles["modal-footer"]}>
            <Link
              to="/room"
              type="button"
              className={`${styles.btn} ${styles["btn-cancel"]}`}
              onClick={onClose}
            >
              Cancel
            </Link>
            <button
              type="submit"
              className={`${styles.btn} ${styles["btn-confirm"]}`}
            >
              Update Room
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditRoom;
