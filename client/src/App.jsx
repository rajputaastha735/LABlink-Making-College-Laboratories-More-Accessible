// client/src/App.jsx
import React, { useState, useEffect, useCallback } from 'react';
import { Navbar } from './components/Navbar.jsx';
import { LiveAlert } from './components/LiveAlert.jsx';
import { EquipmentDiscoveryPage } from './pages/EquipmentDiscoveryPage.jsx';
import { SlotBookingPage } from './pages/SlotBookingPage.jsx';
import { ProjectAccessRequestPage } from './pages/ProjectAccessRequestPage.jsx';
import { ConflictPanelPage } from './pages/ConflictPanelPage.jsx';
import { FacultyApprovalPage } from './pages/FacultyApprovalPage.jsx';
import { UtilisationOptimiserPage } from './pages/UtilisationOptimiserPage.jsx';
import { api } from './api/apiClient.js';

export function App() {
  const [activeTab, setActiveTab] = useState('equipmentDiscovery');
  const [preSelectedEquipment, setPreSelectedEquipment] = useState(null);
  const [prefilledDraft, setPrefilledDraft] = useState(null);
  const [availableUsers, setAvailableUsers] = useState([]);
  const [currentUser, setCurrentUser] = useState({
    id: 'stu-01',
    name: 'Aarav Mehta',
    role: 'student',
    department: 'CSE',
    currentProject: 'Distributed Edge AI for Wildlife Monitoring'
  });

  const [notification, setNotification] = useState(null);

  // Load available users for demo role-switcher
  useEffect(() => {
    async function fetchUsers() {
      try {
        const users = await api.getUsers();
        if (users && users.length > 0) {
          setAvailableUsers(users);
          // Set initial active user if found
          const initialUser = users.find((u) => u.id === 'stu-01') || users[0];
          setCurrentUser(initialUser);
          api.setActiveUser(initialUser);
        }
      } catch (err) {
        // Fallback default
      }
    }
    fetchUsers();
  }, []);

  const handleUserChange = (newUser) => {
    setCurrentUser(newUser);
    api.setActiveUser(newUser);
    notify({
      type: 'info',
      message: `Active profile switched to ${newUser.name} (${newUser.role.toUpperCase()})`
    });
  };

  const handleRoleSwitch = (roleName) => {
    const matching = availableUsers.find((u) => u.role === roleName);
    if (matching) {
      handleUserChange(matching);
    } else {
      const fallback = {
        id: `${roleName}-01`,
        role: roleName,
        name: roleName === 'admin' ? 'Central Lab Admin' : 'Faculty In-Charge',
        department: 'Campus Central'
      };
      handleUserChange(fallback);
    }
  };

  const notify = useCallback((alertObj) => {
    setNotification(alertObj);
    // Auto clear after 7 seconds if not error
    if (alertObj.type !== 'error') {
      setTimeout(() => {
        setNotification((prev) => (prev === alertObj ? null : prev));
      }, 7000);
    }
  }, []);

  const handleSelectForBooking = (equipment) => {
    setPreSelectedEquipment(equipment);
    setActiveTab('slotBooking');
  };

  const handleSelectForRequest = (equipment) => {
    setPreSelectedEquipment(equipment);
    setPrefilledDraft(null);
    setActiveTab('projectAccessRequest');
  };

  const handleUseAiDraft = (draft) => {
    setPrefilledDraft(draft);
    setActiveTab('projectAccessRequest');
    notify({
      type: 'success',
      message: 'Draft applied! Access request form has been prefilled with recommended equipment and slots.'
    });
  };

  return (
    <div className="app-container">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      {/* Global Navigation Header */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        currentUser={currentUser}
        onUserChange={handleUserChange}
        availableUsers={availableUsers}
      />

      {/* Main Content Area */}
      <main id="main-content" className="main-content" tabIndex="-1">
        {/* ARIA Live Notifications */}
        <LiveAlert alert={notification} onDismiss={() => setNotification(null)} />

        {activeTab === 'equipmentDiscovery' && (
          <EquipmentDiscoveryPage
            onSelectForBooking={handleSelectForBooking}
            onSelectForRequest={handleSelectForRequest}
            onUseAiDraft={handleUseAiDraft}
            onNotify={notify}
          />
        )}

        {activeTab === 'slotBooking' && (
          <SlotBookingPage
            preSelectedEquipment={preSelectedEquipment}
            currentUser={currentUser}
            onNotify={notify}
          />
        )}

        {activeTab === 'projectAccessRequest' && (
          <ProjectAccessRequestPage
            preSelectedEquipment={preSelectedEquipment}
            prefilledDraft={prefilledDraft}
            currentUser={currentUser}
            onNotify={notify}
          />
        )}

        {activeTab === 'conflictResolver' && (
          <ConflictPanelPage
            currentUser={currentUser}
            onRoleSwitch={handleRoleSwitch}
            onNotify={notify}
          />
        )}

        {activeTab === 'facultyApproval' && (
          <FacultyApprovalPage
            currentUser={currentUser}
            onRoleSwitch={handleRoleSwitch}
            onNotify={notify}
          />
        )}

        {activeTab === 'utilisationOptimiser' && (
          <UtilisationOptimiserPage
            currentUser={currentUser}
            onRoleSwitch={handleRoleSwitch}
            onNotify={notify}
          />
        )}
      </main>

      {/* Accessible Footer */}
      <footer className="site-footer" role="contentinfo">
        <p>
          <strong>LabLink</strong> — Making College Laboratories More Accessible. Built with Node.js, Express, React, and Plain CSS. WCAG AA Compliant.
        </p>
      </footer>
    </div>
  );
}
