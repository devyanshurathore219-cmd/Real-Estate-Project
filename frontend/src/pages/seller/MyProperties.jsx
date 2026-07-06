import React, { useEffect, useState } from "react";
import { myPropertiesStyles as s } from "../../assets/dummyStyles";
import { useAuth } from "../../context/AuthContext";
import { Link } from "react-router-dom";
import axios from "axios";
import API_URL from "../../config";
import {
  HiOutlineCheckCircle,
  HiOutlineLibrary,
  HiOutlinePencilAlt,
  HiOutlineTrash,
} from "react-icons/hi";
import PropertyCard from "../../components/common/PropertyCard";


const MyProperties = () => {
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const { token, user } = useAuth();

  // to fetch the property coming from the server side for this seller
  const fetchMyProperties = async () => {
    try {
      if (!token) {
        setError("Authentication token not found. Please login again.");
        setLoading(false);
        return;
      }

      console.log("Current User ID:", user?._id);
      console.log("Current User Name:", user?.name);

      const res = await axios.get(`${API_URL}/api/property/my`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      console.log("API Response:", res.data);
      if (res.data.properties && res.data.properties.length > 0) {
        console.log("First property seller ID:", res.data.properties[0].seller);
      }

      const props = Array.isArray(res.data)
        ? res.data
        : res.data.properties || [];

      setProperties(props);
      setLoading(false);
    } catch (err) {
      console.error("Fetch Properties Error:", err);
      const errorMsg = err.response?.data?.message || err.message || "Failed to load your properties";
      setError(errorMsg);
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchMyProperties();
    } else {
      setError("Please login to view your properties.");
      setLoading(false);
    }
  }, [token]);

  // to delete a property
  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this listing?"))
      return;

    try {
      await axios.delete(`${API_URL}/api/property/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      setProperties(properties.filter((p) => p._id !== id));
    } catch (err) {
      alert("Failed to delete a property");
    }
  };

  // to update the status
  const updateStatus = async (id, newStatus) => {
    try {
      await axios.patch(
        `${API_URL}/api/property/${id}/status`,
        {
          status: newStatus,
        },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      setProperties(
        properties.map((p) =>
          p._id === id ? { ...p, status: newStatus } : p
        )
      );
    } catch (err) {
      alert("Failed to update status.");
    }
  };

  if (loading)
    return (
      <div className={s.loaderFullPage}>
        <div className={s.loader}></div>
      </div>
    );

  if (error)
    return (
      <div className={s.fadeIn}>
        <div className={s.header}>
          <div>
            <h1 className={s.heading}>My Listings.</h1>
            <p className={s.subheading}>
              Manage your listed properties and their status.
            </p>
          </div>
          <Link to="/add-property" className={s.addButton}>
            Add New Listing
          </Link>
        </div>
        <div className={s.content}>
          <div className={s.emptyCard} style={{ color: "red" }}>
            <p>{error}</p>
            <button
              onClick={() => fetchMyProperties()}
              style={{
                marginTop: "10px",
                padding: "8px 16px",
                backgroundColor: "#3b82f6",
                color: "white",
                border: "none",
                borderRadius: "4px",
                cursor: "pointer",
              }}
            >
              Retry
            </button>
          </div>
        </div>
      </div>
    );

  const getAvailableStatus = (p) => {
    return "sale";
  };

  return (
    <div className={s.fadeIn}>
      <div className={s.fadeIn}>
        <div className={s.header}>
          <div>
            <h1 className={s.heading}>My Listings.</h1>

            <p className={s.subheading}>
              Manage your listed properties and their status.
            </p>
          </div>

          <Link to="/add-property" className={s.addButton}>
            Add New Listing
          </Link>
        </div>

        <div className={s.content}>
          {!Array.isArray(properties) || properties.length === 0 ? (
            <div className={s.emptyCard}>
              <div className={s.emptyIconWrapper}>
                <HiOutlineLibrary size={40} color="#94a3b8" />
              </div>

              <h2 className={s.emptyTitle}>No Properties found</h2>

              <p className={s.emptyText}>
                Start your journey by adding your first property listing.
              </p>

              <Link to="/add-property" className={s.emptyButton}>
                Add Your First Listing
              </Link>
            </div>
          ) : (
            <div className={s.grid}>
              {properties.map((p) => (
                <PropertyCard
                  key={p._id}
                  property={p}
                  renderActions={() => (
                    <>
                      <div className={s.actionContainer}>
                        <div className={s.selectWrapper}>
                          <select
                            value={
                              p.status === "sale"
                                ? "available"
                                : p.status
                            }
                            onChange={(e) => {
                              const val = e.target.value;

                              if (val === "available") {
                                updateStatus(
                                  p._id,
                                  getAvailableStatus(p)
                                );
                              } else {
                                updateStatus(p._id, val);
                              }
                            }}
                            onClick={(e) => e.stopPropagation()}
                            onMouseDown={(e) => e.stopPropagation()}
                            className={`${s.select} ${
                              p.status === "sold"
                                ? s.selectSold
                                : s.selectAvailable
                            }`}
                          >
                            <option value="available">
                              Available
                            </option>

                            <option value="sold">
                              Sold
                            </option>
                          </select>

                          <div className={s.selectIcon}>
                            <HiOutlineCheckCircle size={14} />
                          </div>
                        </div>

                        <Link
                          to={`/edit-property/${p._id}`}
                          className={s.editButton}
                        >
                          <HiOutlinePencilAlt /> Edit
                        </Link>

                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDelete(p._id);
                          }}
                          className={s.deleteButton}
                        >
                          <HiOutlineTrash />
                        </button>
                      </div>
                    </>
                  )}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default MyProperties;