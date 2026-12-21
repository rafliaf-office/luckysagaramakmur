import { useCallback, useEffect, useState } from 'react';
import { Alert, Badge, Button, ButtonGroup, Card, Col, Form, InputGroup, ListGroup, Modal, Row, Spinner, Table, ToggleButton } from 'react-bootstrap';
import { Link, useParams } from 'react-router-dom';
import api from '../../api/axios';
import AppPagination from '../../components/AppPagination';
import BackButton from '../../components/BackButton';
import ConfirmDeleteModal from '../../components/ConfirmDeleteModal';
import SortableTable, { compareSortValues, isAlreadySortedAsc, SortIcon } from '../../components/SortableTable';
import TomSelectInput from '../../components/TomSelectInput';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { exportDeliveriesToExcel, exportDeliveriesToPdf } from '../../utils/exportDeliveries';
import { formatNumber, formatQty, getTonnageUnit, isPulpProfile } from '../../utils/format';
import { ROLES } from '../../utils/roleRedirect';

export default function ManifestDetailPage() {
  const { id, vesselId: paramVesselId, voyageId: paramVoyageId } = useParams();
  const { hasRole } = useAuth();
  const { showToast } = useToast();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const [deliveryForm, setDeliveryForm] = useState({
    delivery_order_id: '',
    transporter_id: '',
    work_date: new Date().toISOString().slice(0, 10),
    shift_number: '1',
    truck_plate: '',
    driver_name: '',
    qty_delivered: '',
    secondary_qty: '',
    gross_weight_kg: '',
    tare_weight_kg: '',
    specification_ids: [],
  });
  const [submittingDelivery, setSubmittingDelivery] = useState(false);

  const [bulkForm, setBulkForm] = useState({
    work_date: new Date().toISOString().slice(0, 10),
    shift_number: '1',
    hatch_number: '',
    measurement_method: 'weighbridge',
    weight_mt: '',
    equipment_used: '',
  });

  const [doForm, setDoForm] = useState({ do_number: '', transporter_id: '', allocated_qty: '', status: 'open' });
  const [editingDoId, setEditingDoId] = useState(null);
  const [deleteDoTarget, setDeleteDoTarget] = useState(null);
  const [deletingDo, setDeletingDo] = useState(false);
  const [specForm, setSpecForm] = useState({ spec_label: '', nomat_code: '' });
  const [editingSpecId, setEditingSpecId] = useState(null);
  const [deleteSpecTarget, setDeleteSpecTarget] = useState(null);
  const [deletingSpec, setDeletingSpec] = useState(false);

  const [editingDelivery, setEditingDelivery] = useState(null);
  const [editDeliveryForm, setEditDeliveryForm] = useState({
    delivery_order_id: '',
    transporter_id: '',
    work_date: '',
    shift_number: '1',
    truck_plate: '',
    driver_name: '',
    qty_delivered: '',
    secondary_qty: '',
    gross_weight_kg: '',
    tare_weight_kg: '',
    specification_ids: [],
  });
  const [savingEditDelivery, setSavingEditDelivery] = useState(false);

  // WhatsApp Recap modal state
  const [showWaModal, setShowWaModal] = useState(false);
  const [waDate, setWaDate] = useState('');
  const [waShift, setWaShift] = useState('');
  const [waText, setWaText] = useState('');
  const [waLoading, setWaLoading] = useState(false);
  const [waCopied, setWaCopied] = useState(false);

  const [showImportModal, setShowImportModal] = useState(false);
  const [importText, setImportText] = useState('');
  const [importFileName, setImportFileName] = useState('');
  const [importMode, setImportMode] = useState('strict');
  const [importing, setImporting] = useState(false);
  const [deleteDeliveryTarget, setDeleteDeliveryTarget] = useState(null);
  const [deletingDelivery, setDeletingDelivery] = useState(false);
  const [showDeleteAllDeliveries, setShowDeleteAllDeliveries] = useState(false);
  const [deletingAllDeliveries, setDeletingAllDeliveries] = useState(false);

  const [deliverySearch, setDeliverySearch] = useState('');
  const [deliveryDateFilter, setDeliveryDateFilter] = useState('');
  const [deliveryShiftFilter, setDeliveryShiftFilter] = useState('');
  const [deliveryVendorFilter, setDeliveryVendorFilter] = useState('');
  const [deliveryPage, setDeliveryPage] = useState(1);
  const [deliveryPerPage, setDeliveryPerPage] = useState(10);
  const [deliverySort, setDeliverySort] = useState({ key: null, direction: 'asc' });

  const canRecordTally = hasRole([ROLES.SUPERADMIN, ROLES.ADMIN_OPS, ROLES.TALLY]);
  const canCreateMeta = hasRole([ROLES.SUPERADMIN, ROLES.ADMIN_OPS, ROLES.DOC_OFFICER]);

  const loadDetail = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await api.get(`/manifests/${id}`);
      const d = res.data?.data;
      setData(d);

      const firstDo = d.manifest?.delivery_orders?.[0];
      const firstTransporter = firstDo?.transporter_id ?? d.transporters?.[0]?.id ?? '';
      setDeliveryForm((prev) => ({
        ...prev,
        delivery_order_id: prev.delivery_order_id || String(firstDo?.id ?? ''),
        transporter_id: prev.transporter_id || String(firstTransporter),
      }));
      setDoForm((prev) => ({ ...prev, transporter_id: prev.transporter_id || String(firstTransporter) }));
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || 'Gagal memuat detail manifest.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  const fetchWaRecap = useCallback(
    async (dateVal, shiftVal) => {
      setWaLoading(true);
      setWaCopied(false);
      try {
        const res = await api.get(`/manifests/${id}/wa-recap`, {
          params: {
            date: dateVal || undefined,
            shift: shiftVal || undefined,
          },
        });
        setWaText(res.data?.data?.text ?? '');
      } catch {
        setWaText('Gagal memuat rekap WhatsApp.');
      } finally {
        setWaLoading(false);
      }
    },
    [id],
  );

  useEffect(() => {
    if (showWaModal) {
      fetchWaRecap(waDate, waShift);
    }
  }, [showWaModal, waDate, waShift, fetchWaRecap]);

  const handleDoChange = (doId) => {
    const found = data?.manifest?.delivery_orders?.find((o) => String(o.id) === String(doId));
    setDeliveryForm((prev) => ({
      ...prev,
      delivery_order_id: doId,
      transporter_id: found ? String(found.transporter_id) : prev.transporter_id,
    }));
  };

  const handleWeightChange = (field, val) => {
    setDeliveryForm((prev) => {
      const next = { ...prev, [field]: val };
      const isBulk = data?.manifest?.cargo_profile?.handling_mode === 'bulk';
      if (isBulk && (next.gross_weight_kg !== '' || next.tare_weight_kg !== '')) {
        const gross = Number(next.gross_weight_kg || 0);
        const tare = Number(next.tare_weight_kg || 0);
        const netKg = Math.max(0, gross - tare);
        next.qty_delivered = String(Number((netKg / 1000).toFixed(3)));
      }
      return next;
    });
  };

  const toggleSpec = (specId) => {
    setDeliveryForm((prev) => {
      const exists = prev.specification_ids.includes(specId);
      return {
        ...prev,
        specification_ids: exists
          ? prev.specification_ids.filter((x) => x !== specId)
          : [...prev.specification_ids, specId],
      };
    });
  };

  const handleCreateDelivery = async (e) => {
    e.preventDefault();
    setSubmittingDelivery(true);
    setNotice('');
    setErrorMsg('');
    try {
      const res = await api.post(`/manifests/${id}/deliveries`, deliveryForm);
      setNotice(res.data?.message || 'Ritase pengiriman berhasil dicatat.');
      setDeliveryForm((prev) => ({
        ...prev,
        truck_plate: '',
        driver_name: '',
        qty_delivered: '',
        secondary_qty: '',
        gross_weight_kg: '',
        tare_weight_kg: '',
        specification_ids: [],
      }));
      await loadDetail();
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || 'Gagal menyimpan ritase pengiriman.');
    } finally {
      setSubmittingDelivery(false);
    }
  };

  const handleCreateBulkTally = async (e) => {
    e.preventDefault();
    setNotice('');
    setErrorMsg('');
    try {
      const res = await api.post(`/manifests/${id}/bulk-tally`, bulkForm);
      setNotice(res.data?.message || 'Log tally curah berhasil disimpan.');
      setBulkForm((prev) => ({ ...prev, weight_mt: '', hatch_number: '', equipment_used: '' }));
      await loadDetail();
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || 'Gagal menyimpan log curah.');
    }
  };

  const resetDoForm = () => {
    setEditingDoId(null);
    setDoForm((prev) => ({
      do_number: '',
      transporter_id: prev.transporter_id || String(data?.transporters?.[0]?.id ?? ''),
      allocated_qty: '',
      status: 'open',
    }));
  };

  const handleEditDo = (order) => {
    setEditingDoId(order.id);
    setDoForm({
      do_number: order.do_number || '',
      transporter_id: String(order.transporter_id ?? order.transporter?.id ?? ''),
      allocated_qty:
        order.allocated_qty !== null && order.allocated_qty !== undefined ? String(Number(order.allocated_qty)) : '',
      status: order.status || 'open',
    });
  };

  const handleCreateDo = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    try {
      if (editingDoId) {
        await api.put(`/manifests/${id}/delivery-orders/${editingDoId}`, doForm);
        setNotice('Delivery Order (DO) berhasil diperbarui.');
      } else {
        await api.post(`/manifests/${id}/delivery-orders`, doForm);
        setNotice('Delivery Order (DO) baru ditambahkan.');
      }
      resetDoForm();
      await loadDetail();
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || 'Gagal menyimpan DO.');
    }
  };

  const resetSpecForm = () => {
    setEditingSpecId(null);
    setSpecForm({ spec_label: '', nomat_code: '' });
  };

  const handleEditSpec = (spec) => {
    setEditingSpecId(spec.id);
    setSpecForm({
      spec_label: spec.spec_label || '',
      nomat_code: spec.nomat_code || '',
    });
  };

  const handleCreateSpec = async (e) => {
    e.preventDefault();
    try {
      if (editingSpecId) {
        await api.put(`/manifests/${id}/specifications/${editingSpecId}`, specForm);
        setNotice('Spesifikasi / GSM berhasil diperbarui.');
      } else {
        await api.post(`/manifests/${id}/specifications`, specForm);
        setNotice('Spesifikasi ditambahkan.');
      }
      resetSpecForm();
      await loadDetail();
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || 'Gagal menyimpan spesifikasi.');
    }
  };

  const openEditDeliveryModal = (d) => {
    setEditingDelivery(d);
    setEditDeliveryForm({
      delivery_order_id: String(d.delivery_order_id || data?.manifest?.delivery_orders?.[0]?.id || ''),
      transporter_id: String(d.transporter_id || data?.transporters?.[0]?.id || ''),
      work_date: d.work_date || new Date().toISOString().slice(0, 10),
      shift_number: String(d.shift_number || '1'),
      truck_plate: d.truck_plate || '',
      driver_name: d.driver_name || '',
      qty_delivered: d.qty_delivered !== null && d.qty_delivered !== undefined ? String(Number(d.qty_delivered)) : '',
      secondary_qty: d.secondary_qty !== null && d.secondary_qty !== undefined ? String(Number(d.secondary_qty)) : '',
      gross_weight_kg: Number(d.gross_weight_kg || 0) > 0 ? String(Number(d.gross_weight_kg)) : '',
      tare_weight_kg: Number(d.tare_weight_kg || 0) > 0 ? String(Number(d.tare_weight_kg)) : '',
      specification_ids: Array.isArray(d.specification_ids) ? d.specification_ids : [],
    });
  };

  const handleEditDeliveryDoChange = (doId) => {
    const found = data?.manifest?.delivery_orders?.find((o) => String(o.id) === String(doId));
    setEditDeliveryForm((prev) => ({
      ...prev,
      delivery_order_id: doId,
      transporter_id: found ? String(found.transporter_id) : prev.transporter_id,
    }));
  };

  const handleEditDeliveryWeightChange = (field, val) => {
    setEditDeliveryForm((prev) => {
      const next = { ...prev, [field]: val };
      const isBulk = data?.manifest?.cargo_profile?.handling_mode === 'bulk';
      if (isBulk && (next.gross_weight_kg !== '' || next.tare_weight_kg !== '')) {
        const gross = Number(next.gross_weight_kg || 0);
        const tare = Number(next.tare_weight_kg || 0);
        const netKg = Math.max(0, gross - tare);
        next.qty_delivered = String(Number((netKg / 1000).toFixed(3)));
      }
      return next;
    });
  };

  const toggleEditDeliverySpec = (specId) => {
    setEditDeliveryForm((prev) => {
      const exists = prev.specification_ids.includes(specId);
      return {
        ...prev,
        specification_ids: exists
          ? prev.specification_ids.filter((x) => x !== specId)
          : [...prev.specification_ids, specId],
      };
    });
  };

  const handleSubmitEditDelivery = async (e) => {
    e.preventDefault();
    if (!editingDelivery) return;
    setSavingEditDelivery(true);
    setErrorMsg('');
    try {
      await api.put(`/deliveries/${editingDelivery.id}`, editDeliveryForm);
      setEditingDelivery(null);
      await loadDetail();
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || 'Gagal memperbarui ritase.');
    } finally {
      setSavingEditDelivery(false);
    }
  };

  const handleCopyWa = async () => {
    try {
      await navigator.clipboard.writeText(waText);
      setWaCopied(true);
    } catch {
      setWaCopied(false);
    }
  };

  const handleImportFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportFileName(file.name);
    const reader = new FileReader();
    reader.onload = (ev) => {
      setImportText(String(ev.target?.result ?? ''));
    };
    reader.readAsText(file);
  };

  const handleSubmitImportText = async (e) => {
    e.preventDefault();
    if (!importText.trim()) return;
    setImporting(true);
    setErrorMsg('');
    try {
      await api.post(`/manifests/${id}/deliveries/import-text`, {
        raw_text: importText,
        delivery_order_id: deliveryForm.delivery_order_id || undefined,
        transporter_id: deliveryForm.transporter_id || undefined,
        import_mode: importMode,
        replace_existing: importMode === 'replace_all',
      });
      setShowImportModal(false);
      setImportText('');
      setImportFileName('');
      setImportMode('strict');
      await loadDetail();
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || 'Gagal mengimpor teks ritase.');
    } finally {
      setImporting(false);
    }
  };

  if (loading) {
    return (
      <div className="py-5 text-center">
        <Spinner animation="border" variant="primary" />
      </div>
    );
  }

  if (!data?.manifest) {
    return <Alert variant="danger">{errorMsg || 'Manifest tidak ditemukan.'}</Alert>;
  }

  const { manifest, summary, shrinkage, transporters, truck_plates: truckPlates, work_dates: workDates, deliveries, bulk_tally_logs: bulkLogs } = data;
  const profile = manifest.cargo_profile;
  const isBulk = profile?.handling_mode === 'bulk';
  const useSecondary = Boolean(profile?.use_secondary_unit);
  const requireWeighbridge = Boolean(profile?.require_weighbridge);
  const primaryUnit = manifest.unit_type || profile?.default_primary_unit || 'UNIT';
  const secondaryUnit = manifest.secondary_unit_type || profile?.default_secondary_unit || '';
  const tonnageUnit = getTonnageUnit(profile);
  const isPulp = isPulpProfile(profile);
  const activeVesselId = paramVesselId || manifest.vessel_id || manifest.voyage?.vessel_id;
  const activeVoyageId = paramVoyageId || manifest.voyage_id;
  const getSuratJalanPath = (deliveryId) =>
    activeVesselId && activeVoyageId
      ? `/vessels/${activeVesselId}/voyages/${activeVoyageId}/manifests/${manifest.id}/deliveries/${deliveryId}/surat-jalan`
      : `/deliveries/${deliveryId}/surat-jalan`;
  const getNpbPath = (deliveryId) =>
    activeVesselId && activeVoyageId
      ? `/vessels/${activeVesselId}/voyages/${activeVoyageId}/manifests/${manifest.id}/deliveries/${deliveryId}/npb`
      : `/deliveries/${deliveryId}/npb`;
  const netKg = Math.max(0, Number(deliveryForm.gross_weight_kg || 0) - Number(deliveryForm.tare_weight_kg || 0));

  const vendorOptions = Array.from(
    new Set((deliveries ?? []).map((d) => String(d.transporter_name || '').trim()).filter(Boolean)),
  ).sort((a, b) => a.localeCompare(b, 'id', { sensitivity: 'base' }));

  const searchLower = deliverySearch.trim().toLowerCase();
  const filteredDeliveries = (deliveries ?? []).filter((d) => {
    if (deliveryDateFilter && d.work_date !== deliveryDateFilter) {
      return false;
    }
    if (deliveryShiftFilter && String(d.shift_number) !== String(deliveryShiftFilter)) {
      return false;
    }
    if (deliveryVendorFilter && String(d.transporter_name || '').trim() !== deliveryVendorFilter) {
      return false;
    }
    if (searchLower) {
      const haystack = [
        `#${d.trip_sequence}`,
        d.sj_number,
        d.do_number,
        d.truck_plate,
        d.transporter_name,
        d.status,
        ...(d.specifications ?? []),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(searchLower)) {
        return false;
      }
    }
    return true;
  });

  const getDeliverySortVal = (d, key) => {
    switch (key) {
      case 'trip':
        return Number(d.trip_sequence || 0);
      case 'date':
        return `${d.work_date || ''}-${d.shift_number || ''}`;
      case 'truck':
        return `${d.truck_plate || ''} ${d.transporter_name || ''}`;
      case 'qty':
        return Number(d.qty_delivered || 0);
      case 'netto':
        return Number(d.net_weight_kg || 0);
      case 'specs':
        return (d.specifications ?? []).join(', ');
      case 'status':
        return d.status || '';
      default:
        return '';
    }
  };

  const handleDeliverySort = (key) => {
    setDeliveryPage(1);
    setDeliverySort((prev) => {
      if (prev.key === key) {
        return { key, direction: prev.direction === 'asc' ? 'desc' : 'asc' };
      }
      const currentValues = filteredDeliveries.map((d) => getDeliverySortVal(d, key));
      const initialDirection = isAlreadySortedAsc(currentValues) ? 'desc' : 'asc';
      return { key, direction: initialDirection };
    });
  };

  const sortedDeliveries = deliverySort.key
    ? [...filteredDeliveries].sort((a, b) => {
        const cmp = compareSortValues(
          getDeliverySortVal(a, deliverySort.key),
          getDeliverySortVal(b, deliverySort.key),
          deliverySort.direction,
        );
        return cmp !== 0 ? cmp : Number(a.trip_sequence || 0) - Number(b.trip_sequence || 0);
      })
    : filteredDeliveries;

  const totalFiltered = sortedDeliveries.length;
  const totalPages = Math.max(1, Math.ceil(totalFiltered / deliveryPerPage));
  const safePage = Math.min(deliveryPage, totalPages);
  const startIndex = (safePage - 1) * deliveryPerPage;
  const paginatedDeliveries = sortedDeliveries.slice(startIndex, startIndex + deliveryPerPage);
  const filteredTotalQty = sortedDeliveries.reduce((acc, item) => acc + Number(item.qty_delivered || 0), 0);

  const shouldGroupByDateShift =
    deliverySort.key === null || deliverySort.key === 'trip' || deliverySort.key === 'date';

  // Precompute full-filtered totals per (work_date + shift_number) for accurate group badges across pages
  const groupTotalsMap = new Map();
  sortedDeliveries.forEach((d) => {
    const gKey = `${d.work_date || d.work_date_formatted || '-'}|${d.shift_number || '-'}`;
    const prev = groupTotalsMap.get(gKey) || { count: 0, qty: 0 };
    groupTotalsMap.set(gKey, {
      count: prev.count + 1,
      qty: prev.qty + Number(d.qty_delivered || 0),
    });
  });

  const groupedPaginatedDeliveries = [];
  if (shouldGroupByDateShift) {
    paginatedDeliveries.forEach((d) => {
      const gKey = `${d.work_date || d.work_date_formatted || '-'}|${d.shift_number || '-'}`;
      const lastGroup = groupedPaginatedDeliveries[groupedPaginatedDeliveries.length - 1];
      if (!lastGroup || lastGroup.groupKey !== gKey) {
        const totals = groupTotalsMap.get(gKey) || { count: 0, qty: 0 };
        groupedPaginatedDeliveries.push({
          key: `${gKey}-${groupedPaginatedDeliveries.length}`,
          groupKey: gKey,
          workDateFormatted: d.work_date_formatted || d.work_date || '-',
          shiftNumber: d.shift_number || '-',
          totalCount: totals.count,
          totalQty: totals.qty,
          items: [d],
        });
      } else {
        lastGroup.items.push(d);
      }
    });
  }

  return (
    <>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div className="small text-body-secondary">
          Kapal: <strong>{manifest.voyage?.vessel?.vessel_name}</strong> ({manifest.voyage?.voyage_number}) &middot;
          Consignee: <strong>{manifest.consignee?.name}</strong> &middot; Profil:{' '}
          <Badge bg={isBulk ? 'warning' : 'info'}>{profile?.code}</Badge>
        </div>
        <div className="d-flex flex-wrap gap-2">
          {canRecordTally && (
            <Button type="button" variant="outline-primary" size="sm" onClick={() => setShowImportModal(true)}>
              <i className="bi bi-file-earmark-arrow-up me-1" aria-hidden="true" />
              Import Teks / .txt
            </Button>
          )}
          <Button type="button" variant="success" size="sm" onClick={() => setShowWaModal(true)}>
            <i className="bi bi-whatsapp me-1" aria-hidden="true" />
            Rekap WA
          </Button>
          <BackButton
            fallbackTo={
              (paramVesselId || manifest.vessel_id || manifest.voyage?.vessel_id) &&
              (paramVoyageId || manifest.voyage_id)
                ? `/vessels/${paramVesselId || manifest.vessel_id || manifest.voyage?.vessel_id}/voyages/${paramVoyageId || manifest.voyage_id}/manifests`
                : `/voyages/${manifest.voyage_id}`
            }
            fallbackLabel={
              (paramVesselId || manifest.vessel_id || manifest.voyage?.vessel_id) &&
              (paramVoyageId || manifest.voyage_id)
                ? 'Kembali ke Manifest'
                : 'Kembali ke Detail Voyage'
            }
          />
        </div>
      </div>


      {isBulk && shrinkage?.is_alert && (
        <Alert variant="danger" className="d-flex align-items-center gap-2 shadow-sm">
          <i className="bi bi-exclamation-octagon-fill fs-4 flex-shrink-0" aria-hidden="true" />
          <div>
            <strong>Shrinkage Alert (&gt; 0,5%):</strong> Realisasi curah{' '}
            <strong>{formatNumber(shrinkage.realized_mt, 3)} MT</strong> vs Target B/L{' '}
            <strong>{formatNumber(shrinkage.target_mt, 3)} MT</strong>. Susut tercatat{' '}
            <strong>
              {formatNumber(shrinkage.diff_mt, 3)} MT ({formatNumber(shrinkage.shrinkage_pct, 2)}%)
            </strong>
            .
          </div>
        </Alert>
      )}

      <Row className="g-3 mb-4">
        <Col md={4}>
          <Card className="border-0 shadow-sm h-100">
            <Card.Body>
              <div className="text-body-secondary small mb-1">Target Manifest</div>
              <div className="fs-3 fw-bold">
                {formatNumber(summary.target_qty)} {primaryUnit}
              </div>
              {useSecondary && manifest.manifest_secondary_qty ? (
                <div className="small text-body-secondary">
                  {formatNumber(manifest.manifest_secondary_qty)} {secondaryUnit}
                </div>
              ) : (
                Number(manifest.manifest_weight_mt) > 0 && (
                  <div className="small text-body-secondary">
                    {formatNumber(manifest.manifest_weight_mt, 3)} {tonnageUnit}
                  </div>
                )
              )}
            </Card.Body>
          </Card>
        </Col>
        <Col md={4}>
          <Card className="border-0 shadow-sm h-100">
            <Card.Body>
              <div className="text-body-secondary small mb-1">Total Delivered</div>
              <div className="fs-3 fw-bold text-primary">
                {formatNumber(summary.delivered_primary)} {primaryUnit}
              </div>
              {useSecondary ? (
                <div className="small text-body-secondary">
                  {formatNumber(summary.delivered_secondary)} {secondaryUnit}
                </div>
              ) : (
                isBulk && (
                  <div className="small text-body-secondary">
                    Tally Dermaga: {formatNumber(shrinkage?.tally_mt, 3)} MT
                  </div>
                )
              )}
            </Card.Body>
          </Card>
        </Col>
        <Col md={4}>
          <Card className="border-0 shadow-sm h-100">
            <Card.Body>
              <div className="text-body-secondary small mb-1">Balance (Sisa)</div>
              <div className={`fs-3 fw-bold ${summary.balance_primary > 0 ? 'text-warning' : 'text-success'}`}>
                {formatNumber(summary.balance_primary)} {primaryUnit}
              </div>
              {isBulk ? (
                <div className={`small ${shrinkage?.is_alert ? 'text-danger fw-semibold' : 'text-body-secondary'}`}>
                  Selisih Susut: {formatNumber(shrinkage?.shrinkage_pct, 2)}%
                </div>
              ) : (
                <div className="small text-body-secondary">
                  {profile?.ref_label}: {manifest.reference_numbers || '-'}
                </div>
              )}
            </Card.Body>
          </Card>
        </Col>
      </Row>

      <Row className="g-4 mb-4">
        <Col lg={7}>
          <Card className="border-0 shadow-sm h-100">
            <Card.Header className="bg-transparent border-bottom py-3">
              <h2 className="h6 fw-semibold mb-0">
                {isBulk
                  ? 'Input Ritase Timbangan Curah (Bruto - Tara = Netto)'
                  : `Input Cepat Ritase Pengiriman (${profile?.name})`}
              </h2>
            </Card.Header>
            <Card.Body>
              {!manifest.delivery_orders?.length ? (
                <Alert variant="warning" className="small mb-0">
                  Belum ada Delivery Order (DO). Tambahkan DO terlebih dahulu di panel sebelah kanan.
                </Alert>
              ) : canRecordTally ? (
                <form onSubmit={handleCreateDelivery} className="row g-3">
                  <Col md={6}>
                    <Form.Label className="small fw-medium">Delivery Order (DO)</Form.Label>
                    <Form.Select
                      size="sm"
                      value={deliveryForm.delivery_order_id}
                      onChange={(e) => handleDoChange(e.target.value)}
                      required
                    >
                      {manifest.delivery_orders.map((doItem) => (
                        <option key={doItem.id} value={doItem.id}>
                          {doItem.do_number} ({doItem.transporter?.name})
                        </option>
                      ))}
                    </Form.Select>
                  </Col>

                  <Col md={6}>
                    <Form.Label className="small fw-medium">Vendor Truk (Default DO)</Form.Label>
                    <Form.Select
                      size="sm"
                      value={deliveryForm.transporter_id}
                      onChange={(e) => setDeliveryForm({ ...deliveryForm, transporter_id: e.target.value })}
                      required
                    >
                      {transporters?.map((tr) => (
                        <option key={tr.id} value={tr.id}>
                          {tr.name}
                        </option>
                      ))}
                    </Form.Select>
                  </Col>

                  <Col md={4}>
                    <Form.Label className="small fw-medium">Tanggal Kerja</Form.Label>
                    <Form.Control
                      size="sm"
                      type="date"
                      value={deliveryForm.work_date}
                      onChange={(e) => setDeliveryForm({ ...deliveryForm, work_date: e.target.value })}
                      required
                    />
                  </Col>

                  <Col md={4}>
                    <Form.Label className="small fw-medium d-block">Shift</Form.Label>
                    <ButtonGroup size="sm" className="w-100">
                      {['1', '2', '3'].map((sh) => (
                        <ToggleButton
                          key={sh}
                          id={`react-shift-${sh}`}
                          type="radio"
                          variant="outline-primary"
                          name="shift_number"
                          value={sh}
                          checked={deliveryForm.shift_number === sh}
                          onChange={(e) =>
                            setDeliveryForm({ ...deliveryForm, shift_number: e.currentTarget.value })
                          }
                        >
                          Shift {sh}
                        </ToggleButton>
                      ))}
                    </ButtonGroup>
                  </Col>

                  <Col md={4}>
                    <Form.Label htmlFor="react-truck-plate" className="small fw-medium">
                      Nopol Truk
                    </Form.Label>
                    <TomSelectInput
                      id="react-truck-plate"
                      options={truckPlates || []}
                      value={deliveryForm.truck_plate}
                      onChange={(val) => setDeliveryForm((prev) => ({ ...prev, truck_plate: val }))}
                      placeholder="Ketik / pilih nopol..."
                      create
                      required
                    />
                  </Col>

                  <Col xs={12}>
                    <Form.Label className="small fw-medium">Nama Sopir</Form.Label>
                    <Form.Control
                      size="sm"
                      placeholder="Opsional"
                      value={deliveryForm.driver_name}
                      onChange={(e) => setDeliveryForm({ ...deliveryForm, driver_name: e.target.value })}
                    />
                  </Col>

                  {(isBulk || requireWeighbridge) && (
                    <>
                      <Col md={4}>
                        <Form.Label className="small fw-medium">Timbang Bruto (Kg)</Form.Label>
                        <Form.Control
                          size="sm"
                          type="number"
                          step="0.01"
                          min="0"
                          placeholder="Opsional"
                          value={deliveryForm.gross_weight_kg}
                          onChange={(e) => handleWeightChange('gross_weight_kg', e.target.value)}
                        />
                      </Col>
                      <Col md={4}>
                        <Form.Label className="small fw-medium">Timbang Tara (Kg)</Form.Label>
                        <Form.Control
                          size="sm"
                          type="number"
                          step="0.01"
                          min="0"
                          placeholder="Opsional"
                          value={deliveryForm.tare_weight_kg}
                          onChange={(e) => handleWeightChange('tare_weight_kg', e.target.value)}
                        />
                      </Col>
                      <Col md={4}>
                        <Form.Label className="small fw-medium">Netto Otomatis</Form.Label>
                        <div className="form-control form-control-sm bg-body-secondary fw-bold">
                          {formatNumber(netKg)} Kg ({(netKg / 1000).toFixed(3)} MT)
                        </div>
                      </Col>
                    </>
                  )}

                  <Col md={6}>
                    <Form.Label className="small fw-medium">Qty Utama ({primaryUnit})</Form.Label>
                    <InputGroup size="sm">
                      <Form.Control
                        type="number"
                        step={isBulk ? 'any' : '1'}
                        min={isBulk ? '0.001' : '1'}
                        placeholder={isBulk ? 'Contoh: 24.5' : 'Contoh: 6'}
                        value={deliveryForm.qty_delivered}
                        onChange={(e) => setDeliveryForm({ ...deliveryForm, qty_delivered: e.target.value })}
                        required
                      />
                      <InputGroup.Text className="fw-semibold">{primaryUnit}</InputGroup.Text>
                    </InputGroup>
                  </Col>

                  {useSecondary && (
                    <Col md={6}>
                      <Form.Label className="small fw-medium">Qty Sekunder ({secondaryUnit})</Form.Label>
                      <InputGroup size="sm">
                        <Form.Control
                          type="number"
                          step={isBulk ? 'any' : '1'}
                          min="0"
                          placeholder="Contoh: 12"
                          value={deliveryForm.secondary_qty}
                          onChange={(e) => setDeliveryForm({ ...deliveryForm, secondary_qty: e.target.value })}
                        />
                        <InputGroup.Text className="fw-semibold">{secondaryUnit}</InputGroup.Text>
                      </InputGroup>
                    </Col>
                  )}

                  {!isPulp && manifest.specifications?.length > 0 && (
                    <Col xs={12}>
                      <Form.Label className="small fw-medium d-block">
                        Multi-Pilih {profile?.spec_label || 'Spesifikasi'}
                      </Form.Label>
                      <div className="d-flex flex-wrap gap-2">
                        {manifest.specifications.map((sp) => (
                          <ToggleButton
                            key={sp.id}
                            id={`react-spec-${sp.id}`}
                            type="checkbox"
                            variant="outline-primary"
                            size="sm"
                            checked={deliveryForm.specification_ids.includes(sp.id)}
                            value={sp.id}
                            onChange={() => toggleSpec(sp.id)}
                          >
                            {sp.spec_label}
                          </ToggleButton>
                        ))}
                      </div>
                    </Col>
                  )}

                  <Col xs={12}>
                    <Button type="submit" variant="primary" className="fw-semibold" disabled={submittingDelivery}>
                      <i className="bi bi-save2 me-1" aria-hidden="true" />
                      {submittingDelivery ? 'Menyimpan...' : 'Simpan Ritase Pengiriman'}
                    </Button>
                  </Col>
                </form>
              ) : (
                <p className="text-body-secondary small mb-0">Role Anda hanya memiliki akses lihat.</p>
              )}
            </Card.Body>
          </Card>
        </Col>

        <Col lg={5}>
          {isBulk && (
            <Card className="border-0 shadow-sm mb-4">
              <Card.Header className="bg-transparent border-bottom py-3">
                <h3 className="h6 fw-semibold mb-0">Tally Curah Per Shift &amp; Palka</h3>
              </Card.Header>
              <Card.Body>
                {canRecordTally && (
                  <form onSubmit={handleCreateBulkTally} className="row g-2 mb-3">
                    <Col xs={6}>
                      <Form.Control
                        size="sm"
                        type="date"
                        value={bulkForm.work_date}
                        onChange={(e) => setBulkForm({ ...bulkForm, work_date: e.target.value })}
                        required
                      />
                    </Col>
                    <Col xs={6}>
                      <Form.Select
                        size="sm"
                        value={bulkForm.shift_number}
                        onChange={(e) => setBulkForm({ ...bulkForm, shift_number: e.target.value })}
                      >
                        <option value="1">Shift 1</option>
                        <option value="2">Shift 2</option>
                        <option value="3">Shift 3</option>
                      </Form.Select>
                    </Col>
                    <Col xs={6}>
                      <Form.Control
                        size="sm"
                        placeholder="Palka (Palka 1)"
                        value={bulkForm.hatch_number}
                        onChange={(e) => setBulkForm({ ...bulkForm, hatch_number: e.target.value })}
                      />
                    </Col>
                    <Col xs={6}>
                      <Form.Select
                        size="sm"
                        value={bulkForm.measurement_method}
                        onChange={(e) => setBulkForm({ ...bulkForm, measurement_method: e.target.value })}
                      >
                        <option value="weighbridge">Weighbridge</option>
                        <option value="draft_survey">Draft Survey</option>
                        <option value="flow_meter">Flow Meter</option>
                        <option value="grab_estimate">Grab Estimate</option>
                      </Form.Select>
                    </Col>
                    <Col xs={6}>
                      <Form.Control
                        size="sm"
                        type="number"
                        step="0.001"
                        min="0.001"
                        placeholder="Tonase (MT)"
                        value={bulkForm.weight_mt}
                        onChange={(e) => setBulkForm({ ...bulkForm, weight_mt: e.target.value })}
                        required
                      />
                    </Col>
                    <Col xs={6}>
                      <Form.Control
                        size="sm"
                        placeholder="Alat (HMC / Grab)"
                        value={bulkForm.equipment_used}
                        onChange={(e) => setBulkForm({ ...bulkForm, equipment_used: e.target.value })}
                      />
                    </Col>
                    <Col xs={12}>
                      <Button type="submit" size="sm" variant="warning" className="w-100 fw-semibold">
                        Catat Tally Curah
                      </Button>
                    </Col>
                  </form>
                )}

                <SortableTable size="sm" responsive className="align-middle mb-0">
                  <thead>
                    <tr>
                      <th>Tgl/Shift</th>
                      <th>Palka / Metode</th>
                      <th className="text-end">MT</th>
                    </tr>
                  </thead>
                  <tbody>
                    {bulkLogs?.map((log) => (
                      <tr key={log.id}>
                        <td className="small">
                          {log.work_date} S{log.shift_number}
                        </td>
                        <td className="small">
                          {log.hatch_number || '-'} &middot; <code>{log.measurement_method}</code>
                        </td>
                        <td className="text-end fw-semibold">{formatNumber(log.weight_mt, 3)}</td>
                      </tr>
                    ))}
                  </tbody>
                </SortableTable>
              </Card.Body>
            </Card>
          )}

          <Card className="border-0 shadow-sm">
            <Card.Header className="bg-transparent border-bottom py-3">
              <h3 className="h6 fw-semibold mb-0">
                {isPulp
                  ? 'Delivery Order (DO)'
                  : `Delivery Order (DO) & ${profile?.spec_label || 'Spesifikasi'}`}
              </h3>
            </Card.Header>
            <Card.Body>
              {canCreateMeta && (
                <>
                  <form onSubmit={handleCreateDo} className="row g-2 mb-3 pb-3 border-bottom">
                    <Col xs={6}>
                      <Form.Control
                        size="sm"
                        placeholder="No. DO"
                        value={doForm.do_number}
                        onChange={(e) => setDoForm({ ...doForm, do_number: e.target.value })}
                        required
                      />
                    </Col>
                    <Col xs={6}>
                      <Form.Select
                        size="sm"
                        value={doForm.transporter_id}
                        onChange={(e) => setDoForm({ ...doForm, transporter_id: e.target.value })}
                        required
                      >
                        {transporters?.map((tr) => (
                          <option key={tr.id} value={tr.id}>
                            {tr.name}
                          </option>
                        ))}
                      </Form.Select>
                    </Col>
                    <Col xs={6}>
                      <Form.Control
                        size="sm"
                        type="number"
                        step={isBulk ? 'any' : '1'}
                        placeholder={`Alokasi (${primaryUnit})`}
                        value={doForm.allocated_qty}
                        onChange={(e) => setDoForm({ ...doForm, allocated_qty: e.target.value })}
                        required
                      />
                    </Col>
                    {editingDoId && (
                      <Col xs={6}>
                        <Form.Select
                          size="sm"
                          value={doForm.status}
                          onChange={(e) => setDoForm({ ...doForm, status: e.target.value })}
                        >
                          <option value="open">OPEN</option>
                          <option value="partial">PARTIAL</option>
                          <option value="closed">CLOSED</option>
                          <option value="cancelled">CANCELLED</option>
                        </Form.Select>
                      </Col>
                    )}
                    <Col xs={editingDoId ? 12 : 6} className="d-flex gap-1">
                      <Button
                        type="submit"
                        size="sm"
                        variant={editingDoId ? 'warning' : 'outline-primary'}
                        className="flex-grow-1"
                      >
                        {editingDoId ? 'Simpan DO' : 'Tambah DO'}
                      </Button>
                      {editingDoId && (
                        <Button type="button" size="sm" variant="outline-secondary" onClick={resetDoForm}>
                          Batal
                        </Button>
                      )}
                    </Col>
                  </form>

                  {!isPulp && (
                    <form onSubmit={handleCreateSpec} className="row g-2 mb-3">
                      <Col xs={editingSpecId ? 12 : 5} sm={editingSpecId ? 5 : 5}>
                        <Form.Control
                          size="sm"
                          placeholder={editingSpecId ? `Edit ${profile?.spec_label}` : `Tambah ${profile?.spec_label}`}
                          value={specForm.spec_label}
                          onChange={(e) => setSpecForm({ ...specForm, spec_label: e.target.value })}
                          required
                        />
                      </Col>
                      <Col xs={editingSpecId ? 6 : 4} sm={editingSpecId ? 3 : 4}>
                        <Form.Control
                          size="sm"
                          placeholder={profile?.ref_label}
                          value={specForm.nomat_code}
                          onChange={(e) => setSpecForm({ ...specForm, nomat_code: e.target.value })}
                        />
                      </Col>
                      <Col xs={editingSpecId ? 6 : 3} sm={editingSpecId ? 4 : 3} className="d-flex gap-1">
                        <Button
                          type="submit"
                          size="sm"
                          variant={editingSpecId ? 'warning' : 'outline-secondary'}
                          className="flex-grow-1"
                        >
                          {editingSpecId ? 'Simpan' : 'Tambah'}
                        </Button>
                        {editingSpecId && (
                          <Button type="button" size="sm" variant="outline-secondary" onClick={resetSpecForm}>
                            Batal
                          </Button>
                        )}
                      </Col>
                    </form>
                  )}
                </>
              )}

              <div className="small fw-semibold mb-1">Daftar DO:</div>
              <ListGroup variant="flush" className="small mb-0">
                {manifest.delivery_orders?.map((o) => (
                  <ListGroup.Item
                    key={o.id}
                    className="px-0 d-flex justify-content-between align-items-center gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-truncate">
                        <strong>{o.do_number}</strong> &middot; {o.transporter?.name || '-'}
                      </div>
                      <small className="text-body-secondary">
                        Alokasi: {formatQty(o.allocated_qty, isBulk ? 3 : 2)} {primaryUnit}
                      </small>
                    </div>
                    <div className="d-inline-flex align-items-center gap-1 flex-shrink-0">
                      <Badge bg="secondary">{String(o.status).toUpperCase()}</Badge>
                      {canCreateMeta && (
                        <>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline-warning"
                            title="Edit DO Truk"
                            aria-label={`Edit DO ${o.do_number}`}
                            onClick={() => handleEditDo(o)}
                          >
                            <i className="bi bi-pencil-square" aria-hidden="true" />
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline-danger"
                            title="Hapus DO Truk"
                            aria-label={`Hapus DO ${o.do_number}`}
                            onClick={() => setDeleteDoTarget(o)}
                          >
                            <i className="bi bi-trash" aria-hidden="true" />
                          </Button>
                        </>
                      )}
                    </div>
                  </ListGroup.Item>
                ))}
              </ListGroup>

              {!isPulp && manifest.specifications?.length > 0 && (
                <>
                  <div className="small fw-semibold mt-3 pt-3 border-top mb-1">
                    Daftar {profile?.spec_label || 'Spesifikasi'}:
                  </div>
                  <ListGroup variant="flush" className="small mb-0">
                    {manifest.specifications.map((sp) => (
                      <ListGroup.Item
                        key={sp.id}
                        className="px-0 py-1 d-flex justify-content-between align-items-center gap-2"
                      >
                        <div className="min-w-0 text-truncate">
                          <span className="fw-semibold">{sp.spec_label}</span>
                          {sp.nomat_code && (
                            <span className="text-body-secondary ms-1">({sp.nomat_code})</span>
                          )}
                        </div>
                        {canCreateMeta && (
                          <div className="d-inline-flex align-items-center gap-1 flex-shrink-0">
                            <Button
                              type="button"
                              size="sm"
                              variant="outline-warning"
                              title={`Edit ${profile?.spec_label || 'Spesifikasi'}`}
                              aria-label={`Edit ${sp.spec_label}`}
                              onClick={() => handleEditSpec(sp)}
                            >
                              <i className="bi bi-pencil-square" aria-hidden="true" />
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline-danger"
                              title={`Hapus ${profile?.spec_label || 'Spesifikasi'}`}
                              aria-label={`Hapus ${sp.spec_label}`}
                              onClick={() => setDeleteSpecTarget(sp)}
                            >
                              <i className="bi bi-trash" aria-hidden="true" />
                            </Button>
                          </div>
                        )}
                      </ListGroup.Item>
                    ))}
                  </ListGroup>
                </>
              )}
            </Card.Body>
          </Card>
        </Col>
      </Row>

      <Card className="border-0 shadow-sm">
        <Card.Header className="bg-transparent border-bottom py-3">
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
            <div className="d-flex align-items-center gap-2">
              <h3 className="h6 fw-semibold mb-0">
                {manifest.voyage?.vessel?.vessel_name || 'Kapal'}{' '}
                {/^voyage\b/i.test(String(manifest.voyage?.voyage_number || ''))
                  ? manifest.voyage?.voyage_number
                  : `Voyage ${manifest.voyage?.voyage_number || '-'}`}{' '}
                — Rekap Delivery {profile?.name || profile?.code || manifest.commodity_name}
              </h3>
              <Badge bg="secondary">
                {totalFiltered} Ritase &middot; {formatQty(filteredTotalQty, isBulk ? 3 : 2)} {primaryUnit}
              </Badge>
            </div>
            <div className="d-flex flex-wrap gap-1">
              <Button
                type="button"
                size="sm"
                variant="outline-success"
                disabled={filteredDeliveries.length === 0}
                onClick={async () => {
                  await exportDeliveriesToExcel({
                    manifest,
                    deliveries: sortedDeliveries,
                    filters: {
                      date: deliveryDateFilter,
                      shift: deliveryShiftFilter,
                      vendor: deliveryVendorFilter,
                      search: deliverySearch,
                    },
                    primaryUnit,
                    secondaryUnit,
                    useSecondary,
                  });
                  showToast({
                    action: 'create',
                    title: 'Export Excel',
                    message: `Berhasil mengunduh ${filteredDeliveries.length} ritase ke Excel.`,
                  });
                }}
              >
                <i className="bi bi-file-earmark-excel me-1" aria-hidden="true" />
                Export Excel
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline-danger"
                disabled={filteredDeliveries.length === 0}
                onClick={async () => {
                  await exportDeliveriesToPdf({
                    manifest,
                    deliveries: sortedDeliveries,
                    filters: {
                      date: deliveryDateFilter,
                      shift: deliveryShiftFilter,
                      vendor: deliveryVendorFilter,
                      search: deliverySearch,
                    },
                    primaryUnit,
                    secondaryUnit,
                    useSecondary,
                  });
                  showToast({
                    action: 'create',
                    title: 'Export PDF',
                    message: `Berhasil mengunduh ${filteredDeliveries.length} ritase ke PDF.`,
                  });
                }}
              >
                <i className="bi bi-file-earmark-pdf me-1" aria-hidden="true" />
                Export PDF
              </Button>
              {canRecordTally && (
                <Button
                  type="button"
                  size="sm"
                  variant="danger"
                  disabled={(deliveries?.length ?? 0) === 0}
                  onClick={() => setShowDeleteAllDeliveries(true)}
                >
                  <i className="bi bi-trash me-1" aria-hidden="true" />
                  Hapus Semua
                </Button>
              )}
            </div>
          </div>
          <Row className="g-2 align-items-center">
            <Col xs={12} md={3}>
              <Form.Control
                size="sm"
                type="search"
                placeholder="Cari nopol / SJ / DO / vendor / GSM..."
                value={deliverySearch}
                onChange={(e) => {
                  setDeliverySearch(e.target.value);
                  setDeliveryPage(1);
                }}
              />
            </Col>
            <Col xs={6} md={2}>
              <Form.Select
                size="sm"
                aria-label="Filter tanggal"
                value={deliveryDateFilter}
                onChange={(e) => {
                  setDeliveryDateFilter(e.target.value);
                  setDeliveryPage(1);
                }}
              >
                <option value="">Semua Tanggal</option>
                {workDates?.map((wd) => (
                  <option key={wd} value={wd}>
                    {wd}
                  </option>
                ))}
              </Form.Select>
            </Col>
            <Col xs={6} md={2}>
              <Form.Select
                size="sm"
                aria-label="Filter shift"
                value={deliveryShiftFilter}
                onChange={(e) => {
                  setDeliveryShiftFilter(e.target.value);
                  setDeliveryPage(1);
                }}
              >
                <option value="">Semua Shift</option>
                <option value="1">Shift 1 (SATU)</option>
                <option value="2">Shift 2 (DUA)</option>
                <option value="3">Shift 3 (TIGA)</option>
              </Form.Select>
            </Col>
            <Col xs={6} md={3}>
              <Form.Select
                size="sm"
                aria-label="Filter vendor truk"
                value={deliveryVendorFilter}
                onChange={(e) => {
                  setDeliveryVendorFilter(e.target.value);
                  setDeliveryPage(1);
                }}
              >
                <option value="">Semua Vendor Truk</option>
                {vendorOptions.map((vendorName) => (
                  <option key={vendorName} value={vendorName}>
                    {vendorName}
                  </option>
                ))}
              </Form.Select>
            </Col>
            <Col xs={6} md={2}>
              <Form.Select
                size="sm"
                aria-label="Jumlah data per halaman"
                value={deliveryPerPage}
                onChange={(e) => {
                  setDeliveryPerPage(Number(e.target.value));
                  setDeliveryPage(1);
                }}
              >
                <option value={10}>10 / hal</option>
                <option value={20}>20 / hal</option>
                <option value={50}>50 / hal</option>
                <option value={100}>100 / hal</option>
              </Form.Select>
            </Col>
          </Row>
        </Card.Header>
        <Card.Body className="p-0">
          <div className="table-responsive" tabIndex={0} role="region" aria-label="Riwayat ritase pengiriman">
            <Table hover className="align-middle mb-0">
              <thead>
                <tr>
                  {[
                    { key: 'trip', label: 'Trip / SJ' },
                    { key: 'date', label: 'Tanggal & Shift' },
                    { key: 'truck', label: 'Nopol & Vendor' },
                    { key: 'qty', label: 'Muatan' },
                    { key: 'netto', label: 'Timbangan (Netto)' },
                    { key: 'specs', label: 'Spesifikasi' },
                    { key: 'status', label: 'Status' },
                  ].map((col) => {
                    const isActive = deliverySort.key === col.key;
                    return (
                      <th
                        key={col.key}
                        role="button"
                        tabIndex={0}
                        aria-sort={isActive ? (deliverySort.direction === 'asc' ? 'ascending' : 'descending') : 'none'}
                        className={`sortable-th ${isActive ? 'sortable-th-active' : ''}`}
                        onClick={() => handleDeliverySort(col.key)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            handleDeliverySort(col.key);
                          }
                        }}
                      >
                        <span className="d-inline-flex align-items-center">
                          <span>{col.label}</span>
                          <SortIcon active={isActive} direction={deliverySort.direction} />
                        </span>
                      </th>
                    );
                  })}
                  <th className="text-end">Aksi</th>
                </tr>
              </thead>
              {paginatedDeliveries.length === 0 ? (
                <tbody className="table-group-divider align-middle">
                  <tr>
                    <td colSpan={8} className="text-center text-body-secondary py-4">
                      Tidak ada ritase truk yang sesuai filter.
                    </td>
                  </tr>
                </tbody>
              ) : shouldGroupByDateShift ? (
                groupedPaginatedDeliveries.map((group) => (
                  <tbody key={group.key} className="table-group-divider align-middle">
                    <tr className="table-active">
                      <td colSpan={8} className="py-2 px-3">
                        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 small">
                          <div className="d-flex align-items-center gap-2 fw-semibold">
                            <i className="bi bi-calendar-event text-primary" aria-hidden="true" />
                            <span>{group.workDateFormatted}</span>
                            <Badge bg="primary">Shift {group.shiftNumber}</Badge>
                          </div>
                          <div className="text-body-secondary fw-semibold">
                            {group.totalCount} Ritase &middot; {formatQty(group.totalQty, isBulk ? 3 : 2)} {primaryUnit}
                          </div>
                        </div>
                      </td>
                    </tr>
                    {group.items.map((d) => (
                      <tr key={d.id}>
                        <td>
                          <div className="fw-semibold">
                            #{d.trip_sequence} &middot; {d.sj_number}
                          </div>
                          <small className="text-body-secondary">{d.do_number}</small>
                        </td>
                        <td className="small">
                          <div>{d.work_date_formatted}</div>
                          <Badge bg="secondary">Shift {d.shift_number}</Badge>
                        </td>
                        <td>
                          <div className="fw-semibold">{d.truck_plate}</div>
                          <small className="text-body-secondary">{d.transporter_name}</small>
                        </td>
                        <td className="fw-semibold">
                          {formatQty(d.qty_delivered, isBulk ? 3 : 2)} {primaryUnit}
                          {useSecondary && d.secondary_qty !== null && (
                            <div className="small text-body-secondary fw-normal">
                              {formatQty(d.secondary_qty, 2)} {secondaryUnit}
                            </div>
                          )}
                        </td>
                        <td className="small">
                          {d.gross_weight_kg > 0 ? (
                            <>
                              <div>{formatNumber(d.net_weight_kg)} Kg</div>
                              <div className="text-body-secondary">
                                B: {formatNumber(d.gross_weight_kg)} / T: {formatNumber(d.tare_weight_kg)}
                              </div>
                            </>
                          ) : (
                            '-'
                          )}
                        </td>
                        <td>
                          <div className="d-flex flex-wrap gap-1">
                            {d.specifications?.map((sp) => (
                              <Badge key={sp} bg="light" text="dark" className="border">
                                {sp}
                              </Badge>
                            ))}
                          </div>
                        </td>
                        <td>
                          <Badge bg="info">{String(d.status).toUpperCase()}</Badge>
                        </td>
                        <td className="text-end">
                          <div className="d-inline-flex gap-1">
                            <Link
                              to={getSuratJalanPath(d.id)}
                              className="btn btn-sm btn-outline-info"
                              title="Form Surat Jalan"
                              aria-label={`Form Surat Jalan ${d.sj_number}`}
                            >
                              <i className="bi bi-file-earmark-text" aria-hidden="true" />
                            </Link>
                            <Link
                              to={getNpbPath(d.id)}
                              className="btn btn-sm btn-outline-success"
                              title="Nota Penerimaan Barang (NPB)"
                              aria-label={`NPB ${d.sj_number}`}
                            >
                              <i className="bi bi-file-earmark-check" aria-hidden="true" />
                            </Link>
                            {canRecordTally && (
                              <>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline-warning"
                                  title="Edit Ritase / GSM"
                                  aria-label={`Edit ritase ${d.sj_number}`}
                                  onClick={() => openEditDeliveryModal(d)}
                                >
                                  <i className="bi bi-pencil-square" aria-hidden="true" />
                                </Button>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline-danger"
                                  title="Hapus Ritase"
                                  aria-label={`Hapus ritase ${d.sj_number}`}
                                  onClick={() => setDeleteDeliveryTarget(d)}
                                >
                                  <i className="bi bi-trash" aria-hidden="true" />
                                </Button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                ))
              ) : (
                <tbody className="table-group-divider align-middle">
                  {paginatedDeliveries.map((d) => (
                    <tr key={d.id}>
                      <td>
                        <div className="fw-semibold">
                          #{d.trip_sequence} &middot; {d.sj_number}
                        </div>
                        <small className="text-body-secondary">{d.do_number}</small>
                      </td>
                      <td className="small">
                        <div>{d.work_date_formatted}</div>
                        <Badge bg="secondary">Shift {d.shift_number}</Badge>
                      </td>
                      <td>
                        <div className="fw-semibold">{d.truck_plate}</div>
                        <small className="text-body-secondary">
                          {d.transporter_name}
                          {d.driver_name ? ` · ${d.driver_name}` : ''}
                        </small>
                      </td>
                      <td className="fw-semibold">
                        {formatQty(d.qty_delivered, isBulk ? 3 : 2)} {primaryUnit}
                        {useSecondary && d.secondary_qty !== null && (
                          <div className="small text-body-secondary fw-normal">
                            {formatQty(d.secondary_qty, 2)} {secondaryUnit}
                          </div>
                        )}
                      </td>
                      <td className="small">
                        {d.gross_weight_kg > 0 ? (
                          <>
                            <div>{formatNumber(d.net_weight_kg)} Kg</div>
                            <div className="text-body-secondary">
                              B: {formatNumber(d.gross_weight_kg)} / T: {formatNumber(d.tare_weight_kg)}
                            </div>
                          </>
                        ) : (
                          '-'
                        )}
                      </td>
                      <td>
                        <div className="d-flex flex-wrap gap-1">
                          {d.specifications?.map((sp) => (
                            <Badge key={sp} bg="light" text="dark" className="border">
                              {sp}
                            </Badge>
                          ))}
                        </div>
                      </td>
                      <td>
                        <Badge bg="info">{String(d.status).toUpperCase()}</Badge>
                      </td>
                      <td className="text-end">
                        <div className="d-inline-flex gap-1">
                          <Link
                            to={getSuratJalanPath(d.id)}
                            className="btn btn-sm btn-outline-info"
                            title="Form Surat Jalan"
                            aria-label={`Form Surat Jalan ${d.sj_number}`}
                          >
                            <i className="bi bi-file-earmark-text" aria-hidden="true" />
                          </Link>
                          <Link
                            to={getNpbPath(d.id)}
                            className="btn btn-sm btn-outline-success"
                            title="Nota Penerimaan Barang (NPB)"
                            aria-label={`NPB ${d.sj_number}`}
                          >
                            <i className="bi bi-file-earmark-check" aria-hidden="true" />
                          </Link>
                          {canRecordTally && (
                            <>
                              <Button
                                type="button"
                                size="sm"
                                variant="outline-warning"
                                title="Edit Ritase / GSM"
                                aria-label={`Edit ritase ${d.sj_number}`}
                                onClick={() => openEditDeliveryModal(d)}
                              >
                                <i className="bi bi-pencil-square" aria-hidden="true" />
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant="outline-danger"
                                title="Hapus Ritase"
                                aria-label={`Hapus ritase ${d.sj_number}`}
                                onClick={() => setDeleteDeliveryTarget(d)}
                              >
                                <i className="bi bi-trash" aria-hidden="true" />
                              </Button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              )}
            </Table>
          </div>
        </Card.Body>
        {totalFiltered > 0 && (
          <Card.Footer className="bg-transparent border-top py-2 d-flex flex-wrap justify-content-between align-items-center gap-2">
            <small className="text-body-secondary">
              Menampilkan {startIndex + 1}&ndash;{Math.min(startIndex + deliveryPerPage, totalFiltered)} dari{' '}
              {totalFiltered} ritase
            </small>
            <AppPagination
              currentPage={safePage}
              totalPages={totalPages}
              onPageChange={setDeliveryPage}
              ariaLabel="Navigasi halaman riwayat ritase"
            />
          </Card.Footer>
        )}
      </Card>

      <Modal show={showWaModal} onHide={() => setShowWaModal(false)} size="lg" animation>
        <Modal.Header closeButton>
          <Modal.Title>
            <i className="bi bi-whatsapp text-success me-2" aria-hidden="true" />
            Generator Rekap WhatsApp
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Row className="g-2 mb-3">
            <Col sm={6}>
              <Form.Label className="small mb-1">Filter Tanggal</Form.Label>
              <Form.Select size="sm" value={waDate} onChange={(e) => setWaDate(e.target.value)}>
                <option value="">Semua Tanggal</option>
                {workDates?.map((wd) => (
                  <option key={wd} value={wd}>
                    {wd}
                  </option>
                ))}
              </Form.Select>
            </Col>
            <Col sm={6}>
              <Form.Label className="small mb-1">Filter Shift</Form.Label>
              <Form.Select size="sm" value={waShift} onChange={(e) => setWaShift(e.target.value)}>
                <option value="">Semua Shift</option>
                <option value="1">Shift 1 (SATU)</option>
                <option value="2">Shift 2 (DUA)</option>
                <option value="3">Shift 3 (TIGA)</option>
              </Form.Select>
            </Col>
          </Row>

          <Form.Label className="small fw-semibold">Preview Teks WhatsApp</Form.Label>
          <Form.Control
            as="textarea"
            rows={14}
            readOnly
            value={waLoading ? 'Memuat rekap WhatsApp...' : waText}
            className="font-monospace small"
          />
          {waCopied && (
            <div className="small text-success mt-2" role="status">
              <i className="bi bi-check2-all me-1" aria-hidden="true" />
              Teks rekap WhatsApp disalin ke clipboard!
            </div>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button type="button" variant="outline-secondary" onClick={() => setShowWaModal(false)}>
            Tutup
          </Button>
          <Button type="button" variant="success" onClick={handleCopyWa} disabled={waLoading}>
            <i className="bi bi-clipboard me-1" aria-hidden="true" />
            Salin ke Clipboard
          </Button>
        </Modal.Footer>
      </Modal>

      <Modal
        show={showImportModal}
        onHide={() => !importing && setShowImportModal(false)}
        size="lg"
        centered
        animation
      >
        <form onSubmit={handleSubmitImportText}>
          <Modal.Header closeButton={!importing}>
            <Modal.Title className="h5 d-flex align-items-center gap-2">
              <i className="bi bi-file-earmark-arrow-up text-primary" aria-hidden="true" />
              <span>Import Riwayat Ritase Pengiriman (Teks / File .txt)</span>
            </Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <div className="mb-3">
              <Form.Label className="small fw-semibold">Upload File Teks (.txt) — Opsional</Form.Label>
              <Form.Control
                type="file"
                size="sm"
                accept=".txt,text/plain"
                onChange={handleImportFileChange}
              />
              {importFileName && (
                <Form.Text className="text-success">
                  File dimuat: <strong>{importFileName}</strong>
                </Form.Text>
              )}
            </div>

            <div className="mb-3">
              <Form.Label className="small fw-semibold">
                Tempel Teks Rekap Pengiriman <span className="text-danger">*</span>
              </Form.Label>
              <Form.Control
                as="textarea"
                rows={12}
                className="font-monospace small"
                placeholder={`DATE : 20 NOVEMBER 2026\n\nSHIFT 1 ( SATU )\n\n1. L 8220 UD - PPJK ( 6 SB / 12 ROLL ) FC 13.5 GSM\natau format Wood Pulp:\n1. L 8162 UCE - SBS - MULYONO - 24 UNIT`}
                value={importText}
                onChange={(e) => setImportText(e.target.value)}
                required
              />
              <Form.Text className="text-body-secondary">
                Mendukung format <code>NOMAT</code> / <code>NO. PO</code> / <code>NO. SHIPMENT</code>, tanggal (<code>DATE : 07 DECEMBER 2026</code>), shift (<code>SHIFT 1</code>/<code>2</code>/<code>3</code>), nopol, transporter, nama sopir, qty utama/sekunder (baik <code>( 6 SB / 12 ROLL )</code> maupun <code>- SOPIR - 24 UNIT</code>), serta spesifikasi GSM.
              </Form.Text>
            </div>

            <div className="mb-2">
              <Form.Label className="small fw-semibold d-block mb-2">Pilihan Penanganan Data Saat Import</Form.Label>
              <div className="d-flex flex-column gap-2">
                <Form.Check
                  id="import-mode-strict"
                  name="importMode"
                  type="radio"
                  className="small"
                  label={
                    <>
                      <strong>Validasi ketat</strong> &mdash; Tolak import jika ditemukan data ritase yang sudah terdaftar
                    </>
                  }
                  checked={importMode === 'strict'}
                  onChange={() => setImportMode('strict')}
                />
                <Form.Check
                  id="import-mode-append-new"
                  name="importMode"
                  type="radio"
                  className="small"
                  label={
                    <>
                      <strong>Tambahkan data baru saja</strong> &mdash; Lewati data lama yang sudah ada, hanya simpan
                      data baru pada manifest <strong>{manifest.bl_number}</strong>
                    </>
                  }
                  checked={importMode === 'append_new'}
                  onChange={() => setImportMode('append_new')}
                />
                <Form.Check
                  id="import-mode-replace-all"
                  name="importMode"
                  type="radio"
                  className="small"
                  label={
                    <>
                      <strong>Ganti (timpa) semua riwayat lama</strong> khusus pada manifest{' '}
                      <strong>{manifest.bl_number}</strong> ({manifest.commodity_name}) sebelum mengimpor
                    </>
                  }
                  checked={importMode === 'replace_all'}
                  onChange={() => setImportMode('replace_all')}
                />
              </div>
            </div>
            {importMode === 'replace_all' && (
              <Alert variant="warning" className="small py-2 px-3 mt-2 mb-0">
                <i className="bi bi-shield-exclamation me-1" aria-hidden="true" />
                Hanya <strong>{deliveries?.length ?? 0} ritase</strong> milik manifest B/L{' '}
                <code>{manifest.bl_number}</code> (Voyage {manifest.voyage?.voyage_number}) yang akan diganti. Data
                manifest dan voyage lain tidak akan terpengaruh.
              </Alert>
            )}
          </Modal.Body>
          <Modal.Footer>
            <Button
              type="button"
              variant="outline-secondary"
              onClick={() => setShowImportModal(false)}
              disabled={importing}
            >
              Batal
            </Button>
            <Button type="submit" variant="primary" disabled={importing || !importText.trim()}>
              {importing ? (
                <>
                  <Spinner animation="border" size="sm" className="me-1" aria-hidden="true" />
                  Mengimpor...
                </>
              ) : (
                <>
                  <i className="bi bi-cloud-upload me-1" aria-hidden="true" />
                  Simpan ke Database
                </>
              )}
            </Button>
          </Modal.Footer>
        </form>
      </Modal>

      <ConfirmDeleteModal
        show={Boolean(deleteDeliveryTarget)}
        title="Hapus Ritase Pengiriman"
        itemName={
          deleteDeliveryTarget
            ? `#${deleteDeliveryTarget.trip_sequence} ${deleteDeliveryTarget.sj_number} (${deleteDeliveryTarget.truck_plate})`
            : ''
        }
        loading={deletingDelivery}
        onConfirm={async () => {
          if (!deleteDeliveryTarget) return;
          setDeletingDelivery(true);
          setErrorMsg('');
          try {
            await api.delete(`/deliveries/${deleteDeliveryTarget.id}`);
            setDeleteDeliveryTarget(null);
            await loadDetail();
          } catch (err) {
            setErrorMsg(err?.response?.data?.message || 'Gagal menghapus ritase pengiriman.');
            setDeleteDeliveryTarget(null);
          } finally {
            setDeletingDelivery(false);
          }
        }}
        onCancel={() => setDeleteDeliveryTarget(null)}
      />

      <ConfirmDeleteModal
        show={showDeleteAllDeliveries}
        title="Hapus Semua Riwayat Ritase"
        message={
          <>
            Apakah Anda yakin ingin menghapus <strong>semua {deliveries?.length ?? 0} data riwayat ritase</strong>{' '}
            pada manifest <strong>{manifest.bl_number}</strong> ({manifest.commodity_name})? Data manifest dan voyage
            lain tidak akan terpengaruh.
          </>
        }
        confirmLabel="Ya, Hapus Semua"
        loading={deletingAllDeliveries}
        onConfirm={async () => {
          setDeletingAllDeliveries(true);
          setErrorMsg('');
          try {
            await api.delete(`/manifests/${id}/deliveries`);
            setShowDeleteAllDeliveries(false);
            setDeliveryPage(1);
            await loadDetail();
          } catch (err) {
            setErrorMsg(err?.response?.data?.message || 'Gagal menghapus semua riwayat ritase.');
            setShowDeleteAllDeliveries(false);
          } finally {
            setDeletingAllDeliveries(false);
          }
        }}
        onCancel={() => setShowDeleteAllDeliveries(false)}
      />

      <Modal
        show={Boolean(editingDelivery)}
        onHide={() => !savingEditDelivery && setEditingDelivery(null)}
        size="lg"
        centered
        animation
      >
        <form onSubmit={handleSubmitEditDelivery}>
          <Modal.Header closeButton={!savingEditDelivery}>
            <Modal.Title className="h5">
              Edit Ritase #{editingDelivery?.trip_sequence} ({editingDelivery?.truck_plate})
            </Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <Row className="g-3">
              <Col md={6}>
                <Form.Label className="small fw-medium">Delivery Order (DO)</Form.Label>
                <Form.Select
                  size="sm"
                  value={editDeliveryForm.delivery_order_id}
                  onChange={(e) => handleEditDeliveryDoChange(e.target.value)}
                  required
                >
                  {manifest.delivery_orders?.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.do_number} &middot; {o.transporter?.name}
                    </option>
                  ))}
                </Form.Select>
              </Col>
              <Col md={6}>
                <Form.Label className="small fw-medium">Vendor Truk</Form.Label>
                <Form.Select
                  size="sm"
                  value={editDeliveryForm.transporter_id}
                  onChange={(e) => setEditDeliveryForm({ ...editDeliveryForm, transporter_id: e.target.value })}
                  required
                >
                  {transporters?.map((tr) => (
                    <option key={tr.id} value={tr.id}>
                      {tr.name}
                    </option>
                  ))}
                </Form.Select>
              </Col>
              <Col md={4}>
                <Form.Label className="small fw-medium">Tanggal</Form.Label>
                <Form.Control
                  size="sm"
                  type="date"
                  value={editDeliveryForm.work_date}
                  onChange={(e) => setEditDeliveryForm({ ...editDeliveryForm, work_date: e.target.value })}
                  required
                />
              </Col>
              <Col md={4}>
                <Form.Label className="small fw-medium">Shift</Form.Label>
                <Form.Select
                  size="sm"
                  value={editDeliveryForm.shift_number}
                  onChange={(e) => setEditDeliveryForm({ ...editDeliveryForm, shift_number: e.target.value })}
                >
                  <option value="1">Shift 1 (SATU)</option>
                  <option value="2">Shift 2 (DUA)</option>
                  <option value="3">Shift 3 (TIGA)</option>
                </Form.Select>
              </Col>
              <Col md={4}>
                <Form.Label className="small fw-medium">No. Polisi</Form.Label>
                <Form.Control
                  size="sm"
                  value={editDeliveryForm.truck_plate}
                  onChange={(e) => setEditDeliveryForm({ ...editDeliveryForm, truck_plate: e.target.value })}
                  required
                />
              </Col>
              <Col md={6}>
                <Form.Label className="small fw-medium">Nama Sopir</Form.Label>
                <Form.Control
                  size="sm"
                  placeholder="Opsional"
                  value={editDeliveryForm.driver_name}
                  onChange={(e) => setEditDeliveryForm({ ...editDeliveryForm, driver_name: e.target.value })}
                />
              </Col>
              <Col md={useSecondary ? 3 : 6}>
                <Form.Label className="small fw-medium">Qty Utama ({primaryUnit})</Form.Label>
                <Form.Control
                  size="sm"
                  type="number"
                  step={isBulk ? 'any' : '1'}
                  min={isBulk ? '0.001' : '1'}
                  value={editDeliveryForm.qty_delivered}
                  onChange={(e) => setEditDeliveryForm({ ...editDeliveryForm, qty_delivered: e.target.value })}
                  required
                />
              </Col>
              {useSecondary && (
                <Col md={3}>
                  <Form.Label className="small fw-medium">Qty Sekunder ({secondaryUnit})</Form.Label>
                  <Form.Control
                    size="sm"
                    type="number"
                    step={isBulk ? 'any' : '1'}
                    min="0"
                    value={editDeliveryForm.secondary_qty}
                    onChange={(e) => setEditDeliveryForm({ ...editDeliveryForm, secondary_qty: e.target.value })}
                  />
                </Col>
              )}
              {(isBulk || requireWeighbridge) && (
                <>
                  <Col md={4}>
                    <Form.Label className="small fw-medium">Timbang Bruto (Kg)</Form.Label>
                    <Form.Control
                      size="sm"
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="Opsional"
                      value={editDeliveryForm.gross_weight_kg}
                      onChange={(e) => handleEditDeliveryWeightChange('gross_weight_kg', e.target.value)}
                    />
                  </Col>
                  <Col md={4}>
                    <Form.Label className="small fw-medium">Timbang Tara (Kg)</Form.Label>
                    <Form.Control
                      size="sm"
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="Opsional"
                      value={editDeliveryForm.tare_weight_kg}
                      onChange={(e) => handleEditDeliveryWeightChange('tare_weight_kg', e.target.value)}
                    />
                  </Col>
                  <Col md={4}>
                    <Form.Label className="small fw-medium">Netto Otomatis</Form.Label>
                    <div className="form-control form-control-sm bg-body-secondary fw-bold">
                      {formatNumber(
                        Math.max(0, Number(editDeliveryForm.gross_weight_kg || 0) - Number(editDeliveryForm.tare_weight_kg || 0)),
                      )}{' '}
                      Kg
                    </div>
                  </Col>
                </>
              )}
              {!isPulp && manifest.specifications?.length > 0 && (
                <Col xs={12}>
                  <Form.Label className="small fw-medium d-block">
                    Multi-Pilih {profile?.spec_label || 'Spesifikasi'} (GSM)
                  </Form.Label>
                  <div className="d-flex flex-wrap gap-2">
                    {manifest.specifications.map((sp) => (
                      <ToggleButton
                        key={sp.id}
                        id={`edit-delivery-spec-${sp.id}`}
                        type="checkbox"
                        variant="outline-primary"
                        size="sm"
                        checked={editDeliveryForm.specification_ids.includes(sp.id)}
                        value={sp.id}
                        onChange={() => toggleEditDeliverySpec(sp.id)}
                      >
                        {sp.spec_label}
                      </ToggleButton>
                    ))}
                  </div>
                </Col>
              )}
            </Row>
          </Modal.Body>
          <Modal.Footer>
            <Button
              type="button"
              variant="outline-secondary"
              onClick={() => setEditingDelivery(null)}
              disabled={savingEditDelivery}
            >
              Batal
            </Button>
            <Button type="submit" variant="warning" disabled={savingEditDelivery}>
              {savingEditDelivery ? 'Menyimpan...' : 'Simpan Perubahan'}
            </Button>
          </Modal.Footer>
        </form>
      </Modal>

      <ConfirmDeleteModal
        show={Boolean(deleteSpecTarget)}
        title={`Hapus ${profile?.spec_label || 'Spesifikasi'}`}
        itemName={deleteSpecTarget?.spec_label}
        loading={deletingSpec}
        onConfirm={async () => {
          if (!deleteSpecTarget) return;
          setDeletingSpec(true);
          setErrorMsg('');
          try {
            await api.delete(`/manifests/${id}/specifications/${deleteSpecTarget.id}`);
            if (editingSpecId === deleteSpecTarget.id) {
              resetSpecForm();
            }
            setDeleteSpecTarget(null);
            await loadDetail();
          } catch (err) {
            setErrorMsg(err?.response?.data?.message || 'Gagal menghapus spesifikasi.');
            setDeleteSpecTarget(null);
          } finally {
            setDeletingSpec(false);
          }
        }}
        onCancel={() => setDeleteSpecTarget(null)}
      />

      <ConfirmDeleteModal
        show={Boolean(deleteDoTarget)}
        title="Hapus Delivery Order (DO)"
        itemName={
          deleteDoTarget
            ? `${deleteDoTarget.do_number} (${deleteDoTarget.transporter?.name || '-'})`
            : ''
        }
        loading={deletingDo}
        onConfirm={async () => {
          if (!deleteDoTarget) return;
          setDeletingDo(true);
          setErrorMsg('');
          try {
            await api.delete(`/manifests/${id}/delivery-orders/${deleteDoTarget.id}`);
            if (editingDoId === deleteDoTarget.id) {
              resetDoForm();
            }
            setDeleteDoTarget(null);
            await loadDetail();
          } catch (err) {
            setErrorMsg(err?.response?.data?.message || 'Gagal menghapus Delivery Order.');
            setDeleteDoTarget(null);
          } finally {
            setDeletingDo(false);
          }
        }}
        onCancel={() => setDeleteDoTarget(null)}
      />
    </>
  );
}
