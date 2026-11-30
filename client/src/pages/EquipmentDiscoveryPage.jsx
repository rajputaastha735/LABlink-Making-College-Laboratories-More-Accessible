// client/src/pages/EquipmentDiscoveryPage.jsx
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { api } from '../api/apiClient.js';
import { debounce } from '../utils/debounce.js';
import { useAccessibleModal } from '../utils/useAccessibleModal.js';
import { AiAssistantPanel } from '../components/AiAssistantPanel.jsx';
import { EquipmentFilters } from '../components/EquipmentFilters.jsx';
import { EquipmentCard } from '../components/EquipmentCard.jsx';
import { EquipmentDetailsModal } from '../components/EquipmentDetailsModal.jsx';

/**
 * Equipment Discovery page enabling students to search, filter, and inspect
 * laboratory instruments across all departments, with integrated AI project matching.
 */
export function EquipmentDiscoveryPage({ onSelectForBooking, onSelectForRequest, onUseAiDraft, onNotify }) {
  const [equipmentList, setEquipmentList] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters state
  const [searchInput, setSearchInput] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [selectedDept, setSelectedDept] = useState('All');
  const [selectedCat, setSelectedCat] = useState('All');
  const [selectedStatus, setSelectedStatus] = useState('All');

  // AI Assistant Section State
  const [showAiAssistant, setShowAiAssistant] = useState(false);
  const [projectPrompt, setProjectPrompt] = useState('');
  const [aiPromptError, setAiPromptError] = useState('');
  const [aiAnalyzing, setAiAnalyzing] = useState(false);
  const [aiAnalysisResult, setAiAnalysisResult] = useState(null);

  // Modal detail state with accessible focus management
  const [detailItem, setDetailItem] = useState(null);
  const modalRef = useAccessibleModal({
    isOpen: !!detailItem,
    onClose: () => setDetailItem(null)
  });

  const debouncedSetQuery = useMemo(
    () => debounce((val) => setDebouncedQuery(val), 300),
    []
  );

  const handleSearchChange = (e) => {
    const val = e.target.value;
    setSearchInput(val);
    debouncedSetQuery(val);
  };

  const fetchCatalogue = useCallback(async () => {
    try {
      setLoading(true);
      const params = {};
      if (debouncedQuery) params.query = debouncedQuery;
      if (selectedDept !== 'All') params.department = selectedDept;
      if (selectedCat !== 'All') params.category = selectedCat;
      if (selectedStatus !== 'All') params.availability = selectedStatus;

      const data = await api.getEquipment(params);
      setEquipmentList(data.items || []);
      if (data.filters) {
        setDepartments(data.filters.departments || []);
        setCategories(data.filters.categories || []);
      }
    } catch (err) {
      onNotify({ type: 'error', message: `Failed to load equipment catalogue: ${err.message}` });
    } finally {
      setLoading(false);
    }
  }, [debouncedQuery, selectedDept, selectedCat, selectedStatus, onNotify]);

  useEffect(() => {
    fetchCatalogue();
  }, [fetchCatalogue]);

  const clearFilters = () => {
    setSearchInput('');
    setDebouncedQuery('');
    setSelectedDept('All');
    setSelectedCat('All');
    setSelectedStatus('All');
  };

  const handleAiAnalyze = async (e) => {
    e.preventDefault();
    if (!projectPrompt || projectPrompt.trim().length < 10) {
      setAiPromptError('Please describe your project idea in at least 10 characters.');
      onNotify({ type: 'error', message: 'Please describe your project idea in at least 10 characters.' });
      return;
    }
    setAiPromptError('');

    try {
      setAiAnalyzing(true);
      const result = await api.analyzeProjectWithAi(projectPrompt.trim());
      setAiAnalysisResult(result);
      onNotify({
        type: 'success',
        message: `Analysis completed ${result.aiUsed ? 'with Gemini AI' : 'with rule-based keyword matching (aiUsed: false)'}.`
      });
    } catch (err) {
      onNotify({ type: 'error', message: `AI Assistant analysis failed: ${err.message}` });
    } finally {
      setAiAnalyzing(false);
    }
  };

  return (
    <section aria-labelledby="discovery-heading">
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 id="discovery-heading" className="page-title">Equipment Discovery</h1>
          <p className="page-subtitle">
            Search research-grade laboratory equipment across all departments with access policy and eligibility transparency.
          </p>
        </div>

        <button
          type="button"
          className="btn btn-primary"
          style={{ backgroundColor: '#0f766e', borderColor: '#0d9488' }}
          onClick={() => setShowAiAssistant(!showAiAssistant)}
          aria-expanded={showAiAssistant}
          aria-controls="ai-assistant-panel"
        >
          <span aria-hidden="true">✨</span> {showAiAssistant ? 'Hide AI Assistant' : 'LabLink AI Assistant'}
        </button>
      </div>

      <AiAssistantPanel
        show={showAiAssistant}
        projectPrompt={projectPrompt}
        setProjectPrompt={(val) => {
          setProjectPrompt(val);
          if (aiPromptError) setAiPromptError('');
        }}
        aiPromptError={aiPromptError}
        aiAnalyzing={aiAnalyzing}
        aiAnalysisResult={aiAnalysisResult}
        onAiAnalyze={handleAiAnalyze}
        onUseAiDraft={onUseAiDraft}
      />

      <EquipmentFilters
        searchInput={searchInput}
        onSearchChange={handleSearchChange}
        selectedDept={selectedDept}
        onDeptChange={setSelectedDept}
        departments={departments}
        selectedCat={selectedCat}
        onCatChange={setSelectedCat}
        categories={categories}
        selectedStatus={selectedStatus}
        onStatusChange={setSelectedStatus}
      />

      <h2 style={{ fontSize: '1.25rem', fontWeight: 700, margin: '1.25rem 0 0.5rem', color: '#0f172a' }}>
        Laboratory Instruments Catalogue
      </h2>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <p style={{ fontSize: '0.9rem', color: '#475569' }} aria-live="polite">
          Showing <strong>{equipmentList.length}</strong> matching equipment item{equipmentList.length === 1 ? '' : 's'}
        </p>
        {(searchInput || selectedDept !== 'All' || selectedCat !== 'All' || selectedStatus !== 'All') && (
          <button type="button" className="btn btn-secondary" onClick={clearFilters}>
            Clear Filters
          </button>
        )}
      </div>

      {loading ? (
        <div style={{ padding: '3rem', textAlign: 'center', color: '#64748b' }} aria-live="polite">
          Loading equipment catalogue...
        </div>
      ) : equipmentList.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
          <p style={{ fontSize: '1.1rem', fontWeight: 600, color: '#334155' }}>No equipment matches your filters.</p>
          <p style={{ color: '#64748b', marginTop: '0.5rem' }}>Try clearing your search query or department filters.</p>
          <button type="button" className="btn btn-primary" style={{ marginTop: '1rem' }} onClick={clearFilters}>
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="equipment-grid" role="list" aria-label="Laboratory Equipment Items">
          {equipmentList.map((item) => (
            <EquipmentCard
              key={item.id}
              item={item}
              onSelectForBooking={onSelectForBooking}
              onSelectForRequest={onSelectForRequest}
              onOpenDetails={setDetailItem}
            />
          ))}
        </div>
      )}

      <EquipmentDetailsModal
        detailItem={detailItem}
        modalRef={modalRef}
        onClose={() => setDetailItem(null)}
        onSelectForBooking={onSelectForBooking}
      />
    </section>
  );
}
