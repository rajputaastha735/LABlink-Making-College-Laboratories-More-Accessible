// client/src/components/EquipmentFilters.jsx
import React from 'react';

/**
 * Filter and search toolbar for the laboratory equipment discovery catalogue.
 */
export function EquipmentFilters({
  searchInput,
  onSearchChange,
  selectedDept,
  onDeptChange,
  departments,
  selectedCat,
  onCatChange,
  categories,
  selectedStatus,
  onStatusChange
}) {
  return (
    <form
      className="filter-toolbar"
      role="search"
      aria-label="Filter equipment catalogue"
      onSubmit={(e) => e.preventDefault()}
    >
      <div className="form-group" style={{ marginBottom: 0 }}>
        <label htmlFor="search-input" className="form-label">
          Search Catalogue
        </label>
        <input
          id="search-input"
          type="search"
          className="form-input"
          placeholder="Search by instrument name, specs, lab, or tags..."
          value={searchInput}
          onChange={onSearchChange}
          aria-label="Search equipment by keyword"
        />
      </div>

      <div className="form-group" style={{ marginBottom: 0 }}>
        <label htmlFor="dept-filter" className="form-label">
          Department
        </label>
        <select
          id="dept-filter"
          className="form-select"
          value={selectedDept}
          onChange={(e) => onDeptChange(e.target.value)}
        >
          <option value="All">All Departments</option>
          {departments.map((dept) => (
            <option key={dept} value={dept}>
              {dept}
            </option>
          ))}
        </select>
      </div>

      <div className="form-group" style={{ marginBottom: 0 }}>
        <label htmlFor="category-filter" className="form-label">
          Category
        </label>
        <select
          id="category-filter"
          className="form-select"
          value={selectedCat}
          onChange={(e) => onCatChange(e.target.value)}
        >
          <option value="All">All Categories</option>
          {categories.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
      </div>

      <div className="form-group" style={{ marginBottom: 0 }}>
        <label htmlFor="status-filter" className="form-label">
          Availability
        </label>
        <select
          id="status-filter"
          className="form-select"
          value={selectedStatus}
          onChange={(e) => onStatusChange(e.target.value)}
        >
          <option value="All">All Statuses</option>
          <option value="Available">Available</option>
          <option value="In Use">In Use</option>
          <option value="Maintenance">Maintenance</option>
        </select>
      </div>
    </form>
  );
}
