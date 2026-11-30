// client/src/components/Navbar.jsx
import React from 'react';

export function Navbar({ activeTab, setActiveTab, currentUser, onUserChange, availableUsers }) {
  const handleRoleChange = (e) => {
    const newRole = e.target.value;
    // Find first user with that role
    const matchingUser = availableUsers.find(u => u.role === newRole);
    if (matchingUser) {
      onUserChange(matchingUser);
    } else {
      onUserChange({
        id: `${newRole}-01`,
        role: newRole,
        name: newRole === 'admin' ? 'Central Lab Admin' : (newRole === 'faculty' ? 'Dr. Faculty Member' : 'Student Scholar'),
        department: 'Campus Central'
      });
    }
  };

  const handleProfileChange = (e) => {
    const selectedId = e.target.value;
    const user = availableUsers.find(u => u.id === selectedId);
    if (user) {
      onUserChange(user);
    }
  };

  const usersForRole = availableUsers.filter(u => u.role === currentUser.role);

  return (
    <header className="site-header" role="banner">
      <div className="header-inner">
        <div className="brand-wrapper">
          <span className="brand-icon" aria-hidden="true">🔬</span>
          <div>
            <div className="brand-title">LabLink</div>
            <p className="brand-tagline">Making College Laboratories More Accessible</p>
          </div>
        </div>

        {/* Role Switcher Toolbar */}
        <div className="role-switcher-bar" role="region" aria-label="Role and Profile Switcher">
          <label htmlFor="role-select" className="role-switcher-label">Role:</label>
          <select
            id="role-select"
            className="role-select"
            value={currentUser.role}
            onChange={handleRoleChange}
            aria-label="Select User Role"
          >
            <option value="student">Student</option>
            <option value="faculty">Faculty</option>
            <option value="admin">Admin</option>
          </select>

          {usersForRole.length > 0 && (
            <>
              <label htmlFor="user-select" className="role-switcher-label">User:</label>
              <select
                id="user-select"
                className="user-select"
                value={currentUser.id}
                onChange={handleProfileChange}
                aria-label="Select Demo User Profile"
              >
                {usersForRole.map(u => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.department})
                  </option>
                ))}
              </select>
            </>
          )}

          <span className="active-user-badge" aria-label={`Current role: ${currentUser.role}`}>
            {currentUser.role}
          </span>
        </div>
      </div>

      {/* Navigation tabs */}
      <nav className="site-nav" role="navigation" aria-label="Main Navigation">
        <div className="nav-inner">
          <button
            type="button"
            className={`nav-tab-button ${activeTab === 'equipmentDiscovery' ? 'active' : ''}`}
            onClick={() => setActiveTab('equipmentDiscovery')}
            aria-current={activeTab === 'equipmentDiscovery' ? 'page' : undefined}
          >
            <span aria-hidden="true">🔍</span> Equipment Discovery
          </button>

          <button
            type="button"
            className={`nav-tab-button ${activeTab === 'slotBooking' ? 'active' : ''}`}
            onClick={() => setActiveTab('slotBooking')}
            aria-current={activeTab === 'slotBooking' ? 'page' : undefined}
          >
            <span aria-hidden="true">📅</span> Slot Booking
          </button>

          <button
            type="button"
            className={`nav-tab-button ${activeTab === 'projectAccessRequest' ? 'active' : ''}`}
            onClick={() => setActiveTab('projectAccessRequest')}
            aria-current={activeTab === 'projectAccessRequest' ? 'page' : undefined}
          >
            <span aria-hidden="true">📝</span> Project Access Request
          </button>

          <button
            type="button"
            className={`nav-tab-button ${activeTab === 'conflictResolver' ? 'active' : ''}`}
            onClick={() => setActiveTab('conflictResolver')}
            aria-current={activeTab === 'conflictResolver' ? 'page' : undefined}
          >
            <span aria-hidden="true">⚔</span> Conflict Resolver
          </button>

          <button
            type="button"
            className={`nav-tab-button ${activeTab === 'facultyApproval' ? 'active' : ''}`}
            onClick={() => setActiveTab('facultyApproval')}
            aria-current={activeTab === 'facultyApproval' ? 'page' : undefined}
          >
            <span aria-hidden="true">✅</span> Faculty Approval
            {currentUser.role !== 'faculty' && currentUser.role !== 'admin' && (
              <span style={{ fontSize: '0.75rem', opacity: 0.7 }}>(Faculty/Admin)</span>
            )}
          </button>

          <button
            type="button"
            className={`nav-tab-button ${activeTab === 'utilisationOptimiser' ? 'active' : ''}`}
            onClick={() => setActiveTab('utilisationOptimiser')}
            aria-current={activeTab === 'utilisationOptimiser' ? 'page' : undefined}
          >
            <span aria-hidden="true">📊</span> Utilisation Optimiser
            {currentUser.role !== 'admin' && (
              <span style={{ fontSize: '0.75rem', opacity: 0.7 }}>(Admin)</span>
            )}
          </button>
        </div>
      </nav>
    </header>
  );
}
