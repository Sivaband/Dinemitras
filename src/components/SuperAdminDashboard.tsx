/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useAppState } from '../state';
import {
  ShieldAlert,
  Users,
  Building,
  DollarSign,
  TrendingUp,
  Sliders,
  CheckCircle2,
  XCircle,
  Award,
  Calendar,
  Layers,
  Wrench,
  AlertTriangle,
  ExternalLink,
  ChevronRight,
  Plus,
  Trash2,
  X,
  Search,
  Filter,
  Check,
  FileSpreadsheet,
  Info,
  Clock,
  Activity
} from 'lucide-react';
import { BranchComparisonChart } from './DashboardCharts';
import { RestaurantStatus, SubscriptionPlan, UserRole } from '../types';
import AuthPortal from './AuthPortal';
import { supabase } from '../supabaseClient';

export default function SuperAdminDashboard() {
  const {
    restaurants,
    orders,
    superAdminToggleRestaurantStatus,
    superAdminUpdateRestaurantPlan,
    superAdminCreateRestaurant,
    superAdminDeleteRestaurant,
    addSystemNotification,
    currentUser,
    logout,
    approveRestaurant,
    rejectRestaurant,
    suspendRestaurant
  } = useAppState();

  if (!currentUser || currentUser.role !== UserRole.SUPER_ADMIN) {
    return <AuthPortal initialRequestedRole="superadmin" />;
  }

  const [selectedRestFilter, setSelectedRestFilter] = useState<'all' | 'approved' | 'suspended' | 'pending'>('all');

  // Tab control
  const [activeTab, setActiveTab] = useState<'overview' | 'approvals'>('overview');

  // Approvals State
  const [approvalSearch, setApprovalSearch] = useState('');
  const [approvalStatusFilter, setApprovalStatusFilter] = useState<'all' | 'pending' | 'approved' | 'rejected' | 'suspended'>('pending');
  const [approvalPlanFilter, setApprovalPlanFilter] = useState<'all' | 'Free' | 'Growth' | 'Pro'>('all');
  const [approvalTypeFilter, setApprovalTypeFilter] = useState<'all' | 'Restaurant' | 'Cafe' | 'Bakery' | 'Bar' | 'Food Truck'>('all');
  
  // History & Detail States
  const [selectedRestaurant, setSelectedRestaurant] = useState<any | null>(null);
  const [statusHistory, setStatusHistory] = useState<any[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [internalNotesText, setInternalNotesText] = useState('');
  const [isSavingNotes, setIsSavingNotes] = useState(false);
  const [rejectionReasonText, setRejectionReasonText] = useState('');
  const [suspensionReasonText, setSuspensionReasonText] = useState('');
  
  // Action Modals
  const [isApproveConfirmOpen, setIsApproveConfirmOpen] = useState(false);
  const [isRejectConfirmOpen, setIsRejectConfirmOpen] = useState(false);
  const [isSuspendConfirmOpen, setIsSuspendConfirmOpen] = useState(false);
  const [approvalNotesText, setApprovalNotesText] = useState('');

  // Bulk Actions Selection
  const [selectedRestaurantIds, setSelectedRestaurantIds] = useState<string[]>([]);

  // Statistics counts
  const pendingCount = restaurants.filter(r => r.status === 'pending').length;
  const approvedCount = restaurants.filter(r => r.status === 'approved').length;
  const rejectedCount = restaurants.filter(r => r.status === 'rejected').length;
  const suspendedCount = restaurants.filter(r => r.status === 'suspended').length;
  const totalCount = restaurants.length;

  const filteredApprovals = restaurants.filter((r) => {
    const matchesSearch = 
      r.name.toLowerCase().includes(approvalSearch.toLowerCase()) ||
      (r.email && r.email.toLowerCase().includes(approvalSearch.toLowerCase())) ||
      (r.phone && r.phone.toLowerCase().includes(approvalSearch.toLowerCase())) ||
      (r.registrationNumber && r.registrationNumber.toLowerCase().includes(approvalSearch.toLowerCase()));

    const matchesStatus = approvalStatusFilter === 'all' || r.status === approvalStatusFilter;
    const matchesPlan = approvalPlanFilter === 'all' || r.plan === approvalPlanFilter;
    const matchesType = approvalTypeFilter === 'all' || (r.businessType || 'Restaurant') === approvalTypeFilter;
    
    return matchesSearch && matchesStatus && matchesPlan && matchesType;
  });

  const openApprovalDetail = async (rest: any) => {
    setSelectedRestaurant(rest);
    setInternalNotesText(rest.internalNotes || '');
    setIsLoadingHistory(true);
    try {
      const { data, error } = await supabase
        .from('restaurant_status_history')
        .select('*')
        .eq('restaurant_id', rest.id)
        .order('created_at', { ascending: false });
      if (!error && data) {
        setStatusHistory(data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoadingHistory(false);
    }
  };

  const handleSaveInternalNotes = async () => {
    if (!selectedRestaurant) return;
    setIsSavingNotes(true);
    try {
      const { error } = await supabase
        .from('restaurants')
        .update({ internal_notes: internalNotesText })
        .eq('id', selectedRestaurant.id);
      if (!error) {
        addSystemNotification(`💾 Internal notes updated successfully.`);
        restaurants.forEach((r) => {
          if (r.id === selectedRestaurant.id) r.internalNotes = internalNotesText;
        });
      } else {
        alert("Failed to save notes: " + error.message);
      }
    } catch (e: any) {
      alert("Error: " + e.message);
    } finally {
      setIsSavingNotes(false);
    }
  };

  const handleBulkApprove = async () => {
    if (selectedRestaurantIds.length === 0) return;
    let successCount = 0;
    for (const rid of selectedRestaurantIds) {
      const res = await approveRestaurant(rid, 'Bulk approved');
      if (res.success) successCount++;
    }
    addSystemNotification(`🏛️ Bulk approved ${successCount} restaurants.`);
    setSelectedRestaurantIds([]);
  };

  const handleBulkSuspend = async () => {
    if (selectedRestaurantIds.length === 0) return;
    let successCount = 0;
    for (const rid of selectedRestaurantIds) {
      const res = await suspendRestaurant(rid, 'Bulk suspended');
      if (res.success) successCount++;
    }
    addSystemNotification(`🏛️ Bulk suspended ${successCount} restaurants.`);
    setSelectedRestaurantIds([]);
  };

  const handleExportCSV = () => {
    const headers = ['Registration Number', 'Restaurant Name', 'Owner Name', 'Email', 'Phone', 'Status', 'Plan', 'Business Type', 'Registered At'];
    const rows = filteredApprovals.map((r) => [
      r.registrationNumber || `REG-XXXX`,
      r.name,
      r.owner_name || '',
      r.email || '',
      r.phone || '',
      r.status,
      r.plan,
      r.businessType || 'Restaurant',
      r.registeredAt ? new Date(r.registeredAt).toLocaleDateString() : ''
    ]);
    const csvContent = "data:text/csv;charset=utf-8," 
      + [headers.join(','), ...rows.map(e => e.map(val => `"${val}"`).join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `restaurant_directory_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Restaurant Creation & Deletion State
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [createFormError, setCreateFormError] = useState('');
  
  const [restFormName, setRestFormName] = useState('');
  const [restFormDesc, setRestFormDesc] = useState('');
  const [restFormLogo, setRestFormLogo] = useState('https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=200&q=80');
  const [restFormBanner, setRestFormBanner] = useState('https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=800&q=80');
  const [restFormStatus, setRestFormStatus] = useState<RestaurantStatus>(RestaurantStatus.APPROVED);
  const [restFormPlan, setRestFormPlan] = useState<SubscriptionPlan>(SubscriptionPlan.GROWTH);
  const [restFormCuisine, setRestFormCuisine] = useState('Multi-Cuisine');
  const [restFormPrimaryColor, setRestFormPrimaryColor] = useState('#f59e0b');
  const [restFormAccentColor, setRestFormAccentColor] = useState('#10b981');
  const [restFormCurrency, setRestFormCurrency] = useState('INR');
  const [restFormGstPercent, setRestFormGstPercent] = useState(5);
  const [restFormServiceCharge, setRestFormServiceCharge] = useState(5);
  const [restFormPhone, setRestFormPhone] = useState('');

  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [restaurantToDelete, setRestaurantToDelete] = useState<any>(null);

  // Multi-tenant aggregate metrics
  const platformRevenue = orders.reduce((sum, o) => sum + (o.status !== 'cancelled' ? o.totalAmount : 0), 0);
  const totalApprovedTenants = restaurants.filter((r) => r.status === RestaurantStatus.APPROVED).length;
  const totalSuspendedTenants = restaurants.filter((r) => r.status === RestaurantStatus.SUSPENDED).length;

  const filteredRestaurants = restaurants.filter((r) => {
    if (selectedRestFilter === 'all') return true;
    if (selectedRestFilter === 'approved') return r.status === RestaurantStatus.APPROVED;
    if (selectedRestFilter === 'suspended') return r.status === RestaurantStatus.SUSPENDED;
    if (selectedRestFilter === 'pending') return r.status === RestaurantStatus.PENDING;
    return true;
  });

  return (
    <div className="flex-1 bg-[#090a0f] text-slate-100 p-6 overflow-y-auto font-sans select-none">
      
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-800 pb-3.5 mb-6">
        <div>
          <span className="text-[10px] text-rose-400 font-mono font-bold block uppercase tracking-wider">PLATFORM CONSOLE ROOT</span>
          <h3 className="text-sm font-black text-white">SaaS Multi-Tenant Administrator</h3>
        </div>
        <div className="flex items-center gap-3">
          <div className="hidden md:flex flex-col text-right">
            <span className="text-[10px] text-slate-300 font-semibold">{currentUser?.fullName}</span>
            <span className="text-[8px] text-rose-400 font-mono uppercase font-bold">Platform Super Admin</span>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-rose-400 bg-rose-500/10 border border-rose-500/20 px-3 py-1.5 rounded-xl font-mono">
            <ShieldAlert className="w-4 h-4 animate-pulse" />
            <span>Root Permission Verified</span>
          </div>
          <button
            onClick={logout}
            className="text-[10px] bg-rose-500/10 hover:bg-rose-500 hover:text-white border border-rose-500/20 text-rose-400 px-2.5 py-1.5 rounded-lg cursor-pointer transition shrink-0 font-bold"
          >
            Log Out
          </button>
        </div>
      </div>

      {/* Stats Board */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Cumulative Gross SaaS Sales', val: `$${platformRevenue.toFixed(2)}`, desc: 'Gross order billing volume' },
          { label: 'Total Active Tenants', val: totalApprovedTenants, desc: 'Live merchant nodes' },
          { label: 'Suspended Merchants', val: totalSuspendedTenants, desc: 'Violations or unpaid bills' },
          { label: 'Platform Transactions', val: orders.length, desc: 'Realtime order tickets logged' },
        ].map((stat, idx) => (
          <div key={idx} className="bg-[#11131e]/50 border border-slate-800/60 p-4 rounded-2xl shadow-sm">
            <span className="text-[10px] text-slate-400 font-mono uppercase font-semibold block">{stat.label}</span>
            <p className="text-xl font-black mt-1 text-white">{stat.val}</p>
            <p className="text-[9px] text-slate-500 mt-1">{stat.desc}</p>
          </div>
        ))}
      </div>
      
      {/* Navigation Tabs */}
      <div className="flex border-b border-slate-800/80 mb-6">
        <button
          onClick={() => setActiveTab('overview')}
          className={`pb-3 px-6 text-xs font-bold transition cursor-pointer relative ${
            activeTab === 'overview' ? 'text-amber-400 font-extrabold' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          Overview & Directory
          {activeTab === 'overview' && (
            <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-amber-500" />
          )}
        </button>
        <button
          onClick={() => setActiveTab('approvals')}
          className={`pb-3 px-6 text-xs font-bold transition cursor-pointer relative flex items-center gap-2 ${
            activeTab === 'approvals' ? 'text-amber-400 font-extrabold' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          Restaurant Approvals
          {pendingCount > 0 && (
            <span className="bg-amber-500/20 text-amber-400 text-[9px] font-black px-1.5 py-0.5 rounded-full border border-amber-500/30">
              {pendingCount}
            </span>
          )}
          {activeTab === 'approvals' && (
            <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-amber-500" />
          )}
        </button>
      </div>

      {activeTab === 'overview' ? (
        /* Layout split: Overview & Directory */
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Side: Merchant directory */}
          <div className="lg:col-span-2 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <span className="text-xs font-bold text-slate-400 font-mono uppercase">TENANT DIRECTORY</span>
              
              <div className="flex items-center gap-2">
                {/* Filter buttons */}
                <div className="flex bg-slate-900 border border-slate-850 p-1 rounded-xl gap-1">
                  {[
                    { id: 'all', label: 'All' },
                    { id: 'approved', label: 'Approved' },
                    { id: 'suspended', label: 'Suspended' },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      onClick={() => setSelectedRestFilter(opt.id as any)}
                      className={`px-2.5 py-1 rounded-lg text-[9px] font-bold cursor-pointer transition-all ${
                        selectedRestFilter === opt.id
                          ? 'bg-rose-500 text-white'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <button
                  onClick={() => {
                    setRestFormName('');
                    setRestFormDesc('');
                    setRestFormPhone('');
                    setRestFormCuisine('Multi-Cuisine');
                    setRestFormGstPercent(5);
                    setRestFormServiceCharge(5);
                    setRestFormStatus(RestaurantStatus.APPROVED);
                    setRestFormPlan(SubscriptionPlan.GROWTH);
                    setRestFormLogo('https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=200&q=80');
                    setRestFormBanner('https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=800&q=80');
                    setRestFormPrimaryColor('#f59e0b');
                    setRestFormAccentColor('#10b981');
                    setRestFormCurrency('INR');
                    setCreateFormError('');
                    setIsCreateModalOpen(true);
                  }}
                  className="flex items-center gap-1 bg-rose-500 hover:bg-rose-600 text-white px-2.5 py-1 rounded-xl text-[10px] font-bold transition-all shadow-md cursor-pointer border-none"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Register Brand
                </button>
              </div>
            </div>

            {/* Tenants lists cards */}
            <div className="space-y-3.5">
              {filteredRestaurants.map((rest) => {
                const rOrders = orders.filter((o) => o.restaurantId === rest.id);
                const rVolume = rOrders.reduce((sum, o) => sum + (o.status !== 'cancelled' ? o.totalAmount : 0), 0);

                return (
                  <div key={rest.id} className="bg-[#11131e]/70 border border-slate-800 p-4 rounded-2xl shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex items-start gap-3.5 min-w-0">
                      <img
                        src={rest.logo}
                        alt={rest.name}
                        className="w-12 h-12 rounded-xl object-cover border border-slate-800 shrink-0"
                        referrerPolicy="no-referrer"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <h4 className="text-xs font-black text-white leading-tight truncate">{rest.name}</h4>
                          <span className={`text-[8px] font-black uppercase px-2 py-0.2 rounded ${
                            rest.status === RestaurantStatus.APPROVED
                              ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                              : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                          }`}>
                            {rest.status}
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-400 mt-1">{rest.cuisine}</p>
                        <p className="text-[9px] text-slate-500 font-mono mt-0.5">SaaS Sales Volume: ${rVolume.toFixed(2)}</p>
                      </div>
                    </div>

                    {/* Control workflow */}
                    <div className="flex flex-wrap items-center gap-3 border-t md:border-t-0 border-slate-800 pt-3 md:pt-0">
                      {/* Subscription tier switch */}
                      <div>
                        <label className="text-[8px] text-slate-500 font-mono font-semibold block mb-1">PLAN LEVEL</label>
                        <select
                          value={rest.plan}
                          onChange={(e) => superAdminUpdateRestaurantPlan(rest.id, e.target.value as SubscriptionPlan)}
                          className="bg-slate-950 border border-slate-850 rounded p-1 text-[10px] text-white"
                        >
                          <option value={SubscriptionPlan.FREE}>Free Tier</option>
                          <option value={SubscriptionPlan.GROWTH}>Growth Tier</option>
                          <option value={SubscriptionPlan.PRO}>Pro Core Tier</option>
                        </select>
                      </div>

                      {/* Suspension workflow */}
                      <div>
                        <label className="text-[8px] text-slate-500 font-mono font-semibold block mb-1">DATA ISOLATION STATE</label>
                        {rest.status === RestaurantStatus.APPROVED ? (
                          <button
                            onClick={() => superAdminToggleRestaurantStatus(rest.id, RestaurantStatus.SUSPENDED)}
                            className="bg-rose-500/10 hover:bg-rose-500 hover:text-white border border-rose-500/20 hover:border-transparent text-rose-400 font-bold px-2.5 py-1 rounded text-[10px] cursor-pointer"
                          >
                            Suspend Tenant
                          </button>
                        ) : (
                          <button
                            onClick={() => superAdminToggleRestaurantStatus(rest.id, RestaurantStatus.APPROVED)}
                            className="bg-emerald-500/10 hover:bg-emerald-500 hover:text-slate-950 border border-emerald-500/20 hover:border-transparent text-emerald-400 font-bold px-2.5 py-1 rounded text-[10px] cursor-pointer"
                          >
                            Approve Tenant
                          </button>
                        )}
                      </div>

                      {/* Purge Brand workflow */}
                      <div>
                        <label className="text-[8px] text-slate-500 font-mono font-semibold block mb-1">DESTRUCTIVE ACTION</label>
                        <button
                          onClick={() => {
                            setRestaurantToDelete(rest);
                            setIsDeleteModalOpen(true);
                          }}
                          className="bg-rose-600/10 hover:bg-rose-600 text-rose-400 hover:text-white border border-rose-500/20 hover:border-transparent font-bold p-1 rounded text-[10px] cursor-pointer h-7 w-7 flex items-center justify-center transition-colors"
                          title="Purge Merchant Node"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Side: Platform health analytics */}
          <div className="lg:col-span-1 space-y-4">
            <span className="text-xs font-bold text-slate-400 block font-mono uppercase">TENANT VOLUME METER</span>
            
            <div className="bg-[#11131e]/50 border border-slate-800/60 p-4 rounded-2xl shadow-sm">
              <span className="text-[11px] text-slate-400 font-mono font-bold block mb-4 uppercase">Merchant Gross Sales</span>
              <BranchComparisonChart />
            </div>

            {/* System status notices */}
            <div className="bg-[#11131e]/50 border border-slate-800/60 p-4 rounded-2xl shadow-sm space-y-2.5 font-mono text-[9px] text-slate-400">
              <span className="text-xs font-bold text-slate-300 font-sans block uppercase">PLATFORM INFRASTRUCTURE STATUS</span>
              <div className="flex justify-between border-b border-slate-850 pb-1.5">
                <span>● database_pool:</span>
                <span className="text-emerald-400 font-bold">ACTIVE (100%)</span>
              </div>
              <div className="flex justify-between border-b border-slate-850 pb-1.5">
                <span>● realtime_listener:</span>
                <span className="text-emerald-400">ONLINE</span>
              </div>
              <div className="flex justify-between border-b border-slate-850 pb-1.5">
                <span>● tenant_rls_isolation:</span>
                <span className="text-emerald-400">VERIFIED</span>
              </div>
              <div className="flex justify-between">
                <span>● global_latency_avg:</span>
                <span className="text-emerald-400 font-bold">14ms</span>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* Approvals Control Center tab */
        <div className="space-y-6">
          {/* Quick Metrics Badges */}
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            {[
              { label: 'Pending Approvals', count: pendingCount, color: 'text-amber-400 bg-amber-500/10 border-amber-500/20' },
              { label: 'Approved Brands', count: approvedCount, color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20' },
              { label: 'Rejected Applications', count: rejectedCount, color: 'text-rose-400 bg-rose-500/10 border-rose-500/20' },
              { label: 'Suspended Tenancies', count: suspendedCount, color: 'text-red-400 bg-red-500/10 border-red-500/20' },
              { label: 'Total Enrolled Nodes', count: totalCount, color: 'text-slate-400 bg-slate-900 border-slate-805' }
            ].map((card, idx) => (
              <div key={idx} className={`p-4 rounded-2xl border flex flex-col justify-between ${card.color}`}>
                <span className="text-[9px] uppercase font-mono tracking-wider font-extrabold">{card.label}</span>
                <span className="text-2xl font-black mt-2">{card.count}</span>
              </div>
            ))}
          </div>

          {/* Filtering Header */}
          <div className="bg-[#11131e]/50 border border-slate-800/80 p-4 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4">
            
            {/* Search and filters */}
            <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
              <div className="relative w-full sm:w-64">
                <Search className="w-3.5 h-3.5 absolute left-3 top-3 text-slate-500" />
                <input
                  type="text"
                  value={approvalSearch}
                  onChange={(e) => setApprovalSearch(e.target.value)}
                  placeholder="Search by name, email, phone..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs text-white outline-none focus:border-amber-500 transition-colors animate-none"
                />
              </div>

              {/* Status Badges */}
              <div className="flex bg-slate-950 border border-slate-850 p-1 rounded-xl gap-1">
                {[
                  { id: 'all', label: 'All' },
                  { id: 'pending', label: `Pending (${pendingCount})` },
                  { id: 'approved', label: 'Approved' },
                  { id: 'rejected', label: 'Rejected' },
                  { id: 'suspended', label: 'Suspended' }
                ].map((item) => (
                  <button
                    key={item.id}
                    onClick={() => setApprovalStatusFilter(item.id as any)}
                    className={`px-3 py-1.5 rounded-lg text-[9px] font-extrabold cursor-pointer transition-all ${
                      approvalStatusFilter === item.id
                        ? 'bg-amber-500 text-slate-950'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              {/* Business type selector */}
              <select
                value={approvalTypeFilter}
                onChange={(e) => setApprovalTypeFilter(e.target.value as any)}
                className="bg-slate-950 border border-slate-800 rounded-xl p-2 text-xs text-white outline-none font-bold"
              >
                <option value="all">All Business Types</option>
                <option value="Restaurant">Restaurants</option>
                <option value="Cafe">Cafes</option>
                <option value="Bakery">Bakeries</option>
                <option value="Bar">Bars & Pubs</option>
                <option value="Food Truck">Food Trucks</option>
              </select>

              {/* Subscription plan selector */}
              <select
                value={approvalPlanFilter}
                onChange={(e) => setApprovalPlanFilter(e.target.value as any)}
                className="bg-slate-950 border border-slate-800 rounded-xl p-2 text-xs text-white outline-none font-bold"
              >
                <option value="all">All Plans</option>
                <option value="Free">Free Tier</option>
                <option value="Growth">Growth Tier</option>
                <option value="Pro">Pro Core Tier</option>
              </select>
            </div>

            {/* Actions: Export */}
            <button
              onClick={handleExportCSV}
              className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold px-4 py-2 rounded-xl text-xs cursor-pointer border border-slate-700 transition"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
          </div>

          {/* Bulk actions bar */}
          {selectedRestaurantIds.length > 0 && (
            <div className="bg-amber-500/10 border border-amber-500/20 p-3 rounded-2xl flex items-center justify-between">
              <span className="text-xs text-amber-400 font-semibold font-mono">
                Selected {selectedRestaurantIds.length} restaurant(s) for bulk processing
              </span>
              <div className="flex gap-2">
                <button
                  onClick={handleBulkApprove}
                  className="bg-emerald-500 text-slate-950 text-xs font-bold px-3 py-1.5 rounded-lg cursor-pointer transition hover:bg-emerald-600 border-none"
                >
                  Bulk Approve
                </button>
                <button
                  onClick={handleBulkSuspend}
                  className="bg-rose-500 text-white text-xs font-bold px-3 py-1.5 rounded-lg cursor-pointer transition hover:bg-rose-600 border-none"
                >
                  Bulk Suspend
                </button>
                <button
                  onClick={() => setSelectedRestaurantIds([])}
                  className="bg-transparent hover:bg-slate-800 text-slate-400 hover:text-white px-2 py-1.5 rounded-lg text-xs cursor-pointer border-none"
                >
                  Clear Selection
                </button>
              </div>
            </div>
          )}

          {/* Registrations List table */}
          <div className="bg-[#11131e]/40 border border-slate-800/80 rounded-2xl overflow-hidden backdrop-blur-xl">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs font-sans">
                <thead>
                  <tr className="bg-slate-950/80 border-b border-slate-800 text-slate-400 uppercase font-mono text-[9px] tracking-wider">
                    <th className="p-4 w-12 text-center">
                      <input
                        type="checkbox"
                        checked={selectedRestaurantIds.length === filteredApprovals.length && filteredApprovals.length > 0}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedRestaurantIds(filteredApprovals.map((r) => r.id));
                          } else {
                            setSelectedRestaurantIds([]);
                          }
                        }}
                        className="cursor-pointer"
                      />
                    </th>
                    <th className="p-4">Reg Number & Brand</th>
                    <th className="p-4">Owner & Contacts</th>
                    <th className="p-4">Business Type & Plan</th>
                    <th className="p-4">Registered Date</th>
                    <th className="p-4">Status</th>
                    <th className="p-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-850/80">
                  {filteredApprovals.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="p-8 text-center text-slate-500 italic">
                        No restaurant registrations match the selected filter criteria.
                      </td>
                    </tr>
                  ) : (
                    filteredApprovals.map((rest) => (
                      <tr
                        key={rest.id}
                        className="hover:bg-[#151726]/40 cursor-pointer transition-colors duration-150 group"
                        onClick={() => openApprovalDetail(rest)}
                      >
                        {/* Checkbox column */}
                        <td className="p-4 text-center" onClick={(e) => e.stopPropagation()}>
                          <input
                            type="checkbox"
                            checked={selectedRestaurantIds.includes(rest.id)}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setSelectedRestaurantIds((prev) => [...prev, rest.id]);
                              } else {
                                setSelectedRestaurantIds((prev) => prev.filter((id) => id !== rest.id));
                              }
                            }}
                            className="cursor-pointer"
                          />
                        </td>

                        {/* Brand info */}
                        <td className="p-4 flex items-center gap-3">
                          <img
                            src={rest.logo}
                            alt={rest.name}
                            className="w-9 h-9 rounded-lg object-cover border border-slate-800 shrink-0"
                            referrerPolicy="no-referrer"
                          />
                          <div>
                            <span className="font-mono text-[9px] text-slate-500 block">
                              {rest.registrationNumber || 'REG-PENDING'}
                            </span>
                            <span className="font-extrabold text-white group-hover:text-amber-400 transition-colors">
                              {rest.name}
                            </span>
                          </div>
                        </td>

                        {/* Contact info */}
                        <td className="p-4">
                          <span className="text-slate-300 font-bold block">{rest.owner_name || 'Unassigned'}</span>
                          <span className="text-slate-500 block text-[10px]">{rest.email || 'No Email'} • {rest.phone}</span>
                        </td>

                        {/* Vertical & Plan */}
                        <td className="p-4">
                          <span className="text-slate-300 block">{rest.businessType || 'Restaurant'}</span>
                          <span className="text-slate-500 text-[10px] block font-semibold">{rest.plan} Tier</span>
                        </td>

                        {/* Date Registered */}
                        <td className="p-4 text-slate-400">
                          {rest.registeredAt ? new Date(rest.registeredAt).toLocaleDateString() : 'N/A'}
                        </td>

                        {/* Status chip */}
                        <td className="p-4">
                          <span className={`text-[9px] uppercase font-black px-2 py-0.5 rounded-full border ${
                            rest.status === 'approved'
                              ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                              : rest.status === 'pending'
                              ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                              : rest.status === 'rejected'
                              ? 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                              : 'bg-red-500/10 text-red-400 border-red-505/20'
                          }`}>
                            {rest.status}
                          </span>
                        </td>

                        {/* Action buttons */}
                        <td className="p-4 text-right space-x-2" onClick={(e) => e.stopPropagation()}>
                          <button
                            onClick={() => openApprovalDetail(rest)}
                            className="bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold px-2.5 py-1 rounded text-[10px] transition cursor-pointer border border-slate-700"
                          >
                            Details
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ======================================= */}
      {/* MODAL: REGISTER BRAND */}
      <AnimatePresence>
        {isCreateModalOpen && (
          <div className="fixed inset-0 z-55 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm overflow-y-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-xl bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl flex flex-col my-8"
            >
              <div className="bg-slate-950 px-6 py-4 border-b border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Building className="w-4 h-4 text-rose-400" />
                  <h3 className="font-extrabold text-white text-sm font-sans">Register New Merchant Brand</h3>
                </div>
                <button
                  onClick={() => setIsCreateModalOpen(false)}
                  className="p-1 text-slate-400 hover:text-white transition cursor-pointer border-none bg-transparent animate-none"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!restFormName.trim() || !restFormDesc.trim()) {
                    setCreateFormError('Brand Name and Description are required.');
                    return;
                  }
                  const res = superAdminCreateRestaurant({
                    name: restFormName,
                    description: restFormDesc,
                    logo: restFormLogo,
                    banner: restFormBanner,
                    status: restFormStatus,
                    plan: restFormPlan,
                    cuisine: restFormCuisine,
                    primaryColor: restFormPrimaryColor,
                    accentColor: restFormAccentColor,
                    currency: restFormCurrency,
                    gstPercent: Number(restFormGstPercent),
                    serviceChargePercent: Number(restFormServiceCharge),
                    phone: restFormPhone
                  });
                  if (res.success) {
                    setIsCreateModalOpen(false);
                    addSystemNotification(`Successfully registered brand: "${restFormName}"`);
                  } else {
                    setCreateFormError(res.error || 'Failed to register brand.');
                  }
                }}
                className="p-6 space-y-4 overflow-y-auto max-h-[70vh] font-sans text-xs text-slate-300"
              >
                {createFormError && (
                  <div className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-400 rounded-xl font-semibold flex items-center gap-2">
                    <span>⚠️ {createFormError}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Left Col */}
                  <div className="space-y-3">
                    <div>
                      <label className="text-[10px] text-slate-400 font-bold uppercase block mb-1">Brand Name *</label>
                      <input
                        type="text"
                        required
                        value={restFormName}
                        onChange={(e) => setRestFormName(e.target.value)}
                        placeholder="e.g. Spice Symphony"
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-white outline-none focus:border-rose-500 transition-colors animate-none"
                      />
                    </div>

                    <div>
                      <label className="text-[10px] text-slate-400 font-bold uppercase block mb-1">Brand Tagline/Description *</label>
                      <input
                        type="text"
                        required
                        value={restFormDesc}
                        onChange={(e) => setRestFormDesc(e.target.value)}
                        placeholder="e.g. Traditional Indian fine dining and street grills"
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-white outline-none focus:border-rose-500 transition-colors animate-none"
                      />
                    </div>

                    <div>
                      <label className="text-[10px] text-slate-400 font-bold uppercase block mb-1">Cuisine Style</label>
                      <input
                        type="text"
                        value={restFormCuisine}
                        onChange={(e) => setRestFormCuisine(e.target.value)}
                        placeholder="e.g. North Indian, Tandoori"
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-white outline-none focus:border-rose-500 transition-colors animate-none"
                      />
                    </div>

                    <div>
                      <label className="text-[10px] text-slate-400 font-bold uppercase block mb-1">Contact Phone</label>
                      <input
                        type="text"
                        value={restFormPhone}
                        onChange={(e) => setRestFormPhone(e.target.value)}
                        placeholder="e.g. +91 9876543210"
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-white outline-none focus:border-rose-500 transition-colors animate-none"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-[10px] text-slate-400 font-bold uppercase block mb-1">GST (%)</label>
                        <input
                          type="number"
                          value={restFormGstPercent}
                          onChange={(e) => setRestFormGstPercent(Number(e.target.value))}
                          className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-white outline-none focus:border-rose-500 transition-colors animate-none"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-400 font-bold uppercase block mb-1">Serv. Charge (%)</label>
                        <input
                          type="number"
                          value={restFormServiceCharge}
                          onChange={(e) => setRestFormServiceCharge(Number(e.target.value))}
                          className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-white outline-none focus:border-rose-500 transition-colors animate-none"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Right Col */}
                  <div className="space-y-3">
                    <div>
                      <label className="text-[10px] text-slate-400 font-bold uppercase block mb-1">Logo Image URL</label>
                      <input
                        type="text"
                        value={restFormLogo}
                        onChange={(e) => setRestFormLogo(e.target.value)}
                        className="w-full bg-slate-955 border border-slate-800 rounded-xl p-2.5 text-xs text-white outline-none focus:border-rose-500 transition-colors font-mono animate-none"
                      />
                    </div>

                    <div>
                      <label className="text-[10px] text-slate-400 font-bold uppercase block mb-1">Banner Image URL</label>
                      <input
                        type="text"
                        value={restFormBanner}
                        onChange={(e) => setRestFormBanner(e.target.value)}
                        className="w-full bg-slate-955 border border-slate-800 rounded-xl p-2.5 text-xs text-white outline-none focus:border-rose-500 transition-colors font-mono animate-none"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-[10px] text-slate-400 font-bold uppercase block mb-1">Primary Color</label>
                        <input
                          type="color"
                          value={restFormPrimaryColor}
                          onChange={(e) => setRestFormPrimaryColor(e.target.value)}
                          className="w-full h-10 bg-slate-950 border border-slate-800 rounded-xl cursor-pointer"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-400 font-bold uppercase block mb-1">Accent Color</label>
                        <input
                          type="color"
                          value={restFormAccentColor}
                          onChange={(e) => setRestFormAccentColor(e.target.value)}
                          className="w-full h-10 bg-slate-950 border border-slate-800 rounded-xl cursor-pointer"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-[10px] text-slate-400 font-bold uppercase block mb-1">Subscription Plan</label>
                        <select
                          value={restFormPlan}
                          onChange={(e) => setRestFormPlan(e.target.value as any)}
                          className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-white outline-none"
                        >
                          <option value={SubscriptionPlan.FREE}>Free Tier</option>
                          <option value={SubscriptionPlan.GROWTH}>Growth Tier</option>
                          <option value={SubscriptionPlan.PRO}>Pro Core Tier</option>
                        </select>
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-400 font-bold uppercase block mb-1">Currency</label>
                        <select
                          value={restFormCurrency}
                          onChange={(e) => setRestFormCurrency(e.target.value)}
                          className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-white outline-none"
                        >
                          <option value="INR">INR (₹)</option>
                          <option value="USD">USD ($)</option>
                          <option value="EUR">EUR (€)</option>
                          <option value="GBP">GBP (£)</option>
                        </select>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="bg-slate-950 p-4 border-t border-slate-800/60 -mx-6 -mb-6 flex items-center justify-stretch gap-3">
                  <button
                    type="button"
                    onClick={() => setIsCreateModalOpen(false)}
                    className="flex-1 py-2.5 bg-slate-900 border border-slate-850 text-slate-400 hover:text-white rounded-xl text-xs font-bold transition cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-2.5 rounded-xl text-xs font-black transition cursor-pointer text-white bg-rose-600 hover:bg-rose-700"
                  >
                    Register Brand
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ======================================= */}
      {/* MODAL: DELETE BRAND CONFIRMATION */}
      {/* ======================================= */}
      <AnimatePresence>
        {isDeleteModalOpen && restaurantToDelete && (
          <div className="fixed inset-0 z-55 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl flex flex-col font-sans text-xs"
            >
              <div className="bg-rose-950/40 px-6 py-4 border-b border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-2 text-rose-400">
                  <Trash2 className="w-4 h-4" />
                  <h3 className="font-extrabold text-sm">Purge Merchant Node</h3>
                </div>
                <button
                  onClick={() => setIsDeleteModalOpen(false)}
                  className="p-1 text-slate-400 hover:text-white transition cursor-pointer border-none bg-transparent animate-none"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-6 space-y-4">
                <p className="text-slate-300 leading-relaxed">
                  Are you absolutely certain you want to purge the tenant brand <strong className="text-white">"{restaurantToDelete.name}"</strong>?
                </p>
                <div className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-400 rounded-xl leading-relaxed font-mono text-[11px]">
                  ⚠️ This action will completely wipe all branches, tables, menus, orders, and configuration files associated with this brand. This cannot be undone.
                </div>
              </div>

              <div className="bg-slate-950 p-4 border-t border-slate-800/60 flex items-center justify-stretch gap-3">
                <button
                  onClick={() => setIsDeleteModalOpen(false)}
                  className="flex-1 py-2 bg-slate-900 border border-slate-850 text-slate-400 hover:text-white rounded-xl text-xs font-bold transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    const res = superAdminDeleteRestaurant(restaurantToDelete.id);
                    if (res.success) {
                      setIsDeleteModalOpen(false);
                      addSystemNotification(`Successfully purged brand node: "${restaurantToDelete.name}"`);
                    } else {
                      alert(res.error || 'Failed to delete restaurant.');
                    }
                  }}
                  className="flex-1 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition cursor-pointer border-none"
                >
                  Purge Tenant
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      {/* ======================================= */}
      <AnimatePresence>
        {selectedRestaurant && (
          <div className="fixed inset-0 z-55 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm overflow-y-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-4xl bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl flex flex-col my-8 font-sans text-xs"
            >
              {/* Banner / Header */}
              <div className="relative h-28 bg-slate-950 overflow-hidden">
                <img
                  src={selectedRestaurant.banner || 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=800&q=80'}
                  alt="banner"
                  className="w-full h-full object-cover opacity-35"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-900 to-transparent" />
                <button
                  onClick={() => setSelectedRestaurant(null)}
                  className="absolute top-4 right-4 p-1.5 bg-slate-950/80 hover:bg-slate-800 rounded-full text-slate-400 hover:text-white transition cursor-pointer border border-slate-800"
                >
                  <X className="w-4 h-4" />
                </button>
                <div className="absolute bottom-4 left-6 flex items-end gap-4">
                  <img
                    src={selectedRestaurant.logo}
                    alt={selectedRestaurant.name}
                    className="w-16 h-16 rounded-xl object-cover border-2 border-slate-800 shadow-lg"
                    referrerPolicy="no-referrer"
                  />
                  <div className="pb-1">
                    <span className="font-mono text-[9px] text-slate-400 font-bold block uppercase tracking-wider">
                      {selectedRestaurant.registrationNumber || 'REG-XXXXXX'}
                    </span>
                    <h3 className="font-black text-white text-base leading-tight mt-0.5">
                      {selectedRestaurant.name}
                    </h3>
                  </div>
                </div>
              </div>

              {/* Main Content Body */}
              <div className="p-6 grid grid-cols-1 lg:grid-cols-2 gap-6 overflow-y-auto max-h-[60vh]">
                
                {/* Left Side: Detail Attributes */}
                <div className="space-y-5">
                  <div className="bg-slate-950/50 border border-slate-850 p-4 rounded-2xl space-y-3">
                    <span className="text-[10px] text-slate-400 font-mono font-bold block uppercase">Business Specifications</span>
                    
                    <div className="grid grid-cols-2 gap-3 text-[11px]">
                      <div>
                        <span className="text-slate-500 block mb-0.5">Owner Name:</span>
                        <span className="text-white font-bold">{selectedRestaurant.owner_name || 'N/A'}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 block mb-0.5">Business Vertical:</span>
                        <span className="text-slate-300 font-semibold">{selectedRestaurant.businessType || 'Restaurant'}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 block mb-0.5">Email Address:</span>
                        <span className="text-slate-300 truncate block">{selectedRestaurant.email || 'N/A'}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 block mb-0.5">Contact Number:</span>
                        <span className="text-slate-300 block">{selectedRestaurant.phone || 'N/A'}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 block mb-0.5">GSTIN:</span>
                        <span className="text-slate-300 block font-mono uppercase">{selectedRestaurant.gstin || 'NOT PROVIDED'}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 block mb-0.5">FSSAI Licence:</span>
                        <span className="text-slate-300 block font-mono">{selectedRestaurant.fssai || 'NOT PROVIDED'}</span>
                      </div>
                    </div>

                    <div className="border-t border-slate-850 pt-3 text-[11px]">
                      <span className="text-slate-500 block mb-0.5">Corporate Address:</span>
                      <p className="text-slate-300 leading-relaxed">{selectedRestaurant.address || 'No address specified.'}</p>
                    </div>
                  </div>

                  {/* Internal Administrative Notes */}
                  <div className="bg-slate-950/50 border border-slate-850 p-4 rounded-2xl space-y-3">
                    <span className="text-[10px] text-slate-400 font-mono font-bold block uppercase">Internal Super Admin Notes</span>
                    <textarea
                      value={internalNotesText}
                      onChange={(e) => setInternalNotesText(e.target.value)}
                      placeholder="Enter verification notes, fraud review audits, compliance updates..."
                      rows={3}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-white outline-none focus:border-amber-500 transition-colors resize-none animate-none"
                    />
                    <div className="flex justify-end">
                      <button
                        onClick={handleSaveInternalNotes}
                        disabled={isSavingNotes}
                        className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold px-4 py-1.5 rounded-lg cursor-pointer text-[10px] transition border-none shadow"
                      >
                        {isSavingNotes ? 'Saving...' : 'Save Internal Notes'}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Right Side: Timeline history log */}
                <div className="space-y-4">
                  <span className="text-[10px] text-slate-400 font-mono font-bold block uppercase">Verification Status History</span>
                  
                  {isLoadingHistory ? (
                    <div className="text-center py-8 text-slate-500 flex items-center justify-center gap-2">
                      <Clock className="w-4 h-4 animate-spin" />
                      <span>Loading status history timeline...</span>
                    </div>
                  ) : statusHistory.length === 0 ? (
                    <div className="bg-slate-950/40 border border-slate-850 p-6 rounded-2xl text-center text-slate-500 italic">
                      No status transitions recorded. Default registration is pending review.
                    </div>
                  ) : (
                    <div className="space-y-4 pl-4 border-l border-slate-800">
                      {statusHistory.map((hist, idx) => (
                        <div key={idx} className="relative pb-1">
                          {/* Timeline bullet */}
                          <div className={`absolute -left-[21px] top-1 w-2.5 h-2.5 rounded-full border-2 ${
                            hist.new_status === 'approved' 
                              ? 'bg-emerald-500 border-slate-900 shadow'
                              : hist.new_status === 'rejected'
                              ? 'bg-rose-500 border-slate-900 shadow'
                              : hist.new_status === 'suspended'
                              ? 'bg-red-500 border-slate-900 shadow'
                              : 'bg-amber-500 border-slate-900 shadow'
                          }`} />
                          
                          <div className="flex justify-between items-start">
                            <div>
                              <span className="font-extrabold text-white text-[11px] capitalize">
                                Transitioned to {hist.new_status}
                              </span>
                              <span className="text-[9px] text-slate-500 block mt-0.5">
                                Changed by: {hist.profiles?.full_name || 'System Admin'}
                              </span>
                            </div>
                            <span className="text-[9px] text-slate-500 font-mono">
                              {new Date(hist.created_at).toLocaleString()}
                            </span>
                          </div>

                          {(hist.reason || hist.notes) && (
                            <p className="mt-1.5 p-2 bg-slate-950 border border-slate-850 rounded-lg text-slate-400 text-[10px] leading-relaxed italic">
                              "{hist.reason || hist.notes}"
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Bottom Actions Bar */}
              <div className="bg-slate-950 p-4 border-t border-slate-800/60 flex flex-wrap items-center justify-between gap-3">
                <div className="flex gap-2">
                  {selectedRestaurant.status === 'pending' && (
                    <>
                      <button
                        onClick={() => {
                          setApprovalNotesText('');
                          setIsApproveConfirmOpen(true);
                        }}
                        className="bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold px-4 py-2 rounded-xl text-xs cursor-pointer border-none transition"
                      >
                        Approve Brand
                      </button>
                      <button
                        onClick={() => {
                          setRejectionReasonText('');
                          setIsRejectConfirmOpen(true);
                        }}
                        className="bg-rose-500 hover:bg-rose-600 text-white font-bold px-4 py-2 rounded-xl text-xs cursor-pointer border-none transition"
                      >
                        Reject Registration
                      </button>
                    </>
                  )}

                  {selectedRestaurant.status === 'approved' && (
                    <button
                      onClick={() => {
                        setSuspensionReasonText('');
                        setIsSuspendConfirmOpen(true);
                      }}
                      className="bg-red-500 hover:bg-red-600 text-white font-bold px-4 py-2 rounded-xl text-xs cursor-pointer border-none transition"
                    >
                      Suspend Merchant
                    </button>
                  )}

                  {(selectedRestaurant.status === 'suspended' || selectedRestaurant.status === 'rejected') && (
                    <button
                      onClick={async () => {
                        const res = await approveRestaurant(selectedRestaurant.id, 'Re-approved/Re-activated from console');
                        if (res.success) {
                          setSelectedRestaurant(null);
                        } else {
                          alert(res.error);
                        }
                      }}
                      className="bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold px-4 py-2 rounded-xl text-xs cursor-pointer border-none transition"
                    >
                      Re-Approve Tenant
                    </button>
                  )}
                </div>

                <button
                  onClick={() => setSelectedRestaurant(null)}
                  className="py-2 px-4 bg-slate-900 border border-slate-850 hover:bg-slate-800 text-slate-300 font-bold rounded-xl text-xs transition cursor-pointer"
                >
                  Close Panel
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Confirmation Overlays */}
      <AnimatePresence>
        {isApproveConfirmOpen && selectedRestaurant && (
          <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-slate-950/90 backdrop-blur-sm">
            <motion.div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl space-y-4">
              <h3 className="text-sm font-extrabold text-white">Confirm Restaurant Approval</h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                You are about to approve <strong className="text-white">"{selectedRestaurant.name}"</strong>. This will automatically:
                <br />1. Seed their default Main Branch and dining tables.
                <br />2. Configure free trial subscription settings.
                <br />3. Enable complete system access for all linked staff profiles.
              </p>
              <div>
                <label className="text-[9px] uppercase font-mono text-slate-500 font-bold block mb-1">Approval Notes (Optional)</label>
                <input
                  type="text"
                  value={approvalNotesText}
                  onChange={(e) => setApprovalNotesText(e.target.value)}
                  placeholder="Verification verified, standard tier set..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2 text-xs text-white outline-none focus:border-emerald-500 transition-colors animate-none"
                />
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setIsApproveConfirmOpen(false)}
                  className="flex-1 py-2 bg-slate-850 hover:bg-slate-850 text-slate-400 rounded-xl font-bold transition cursor-pointer border-none"
                >
                  Cancel
                </button>
                <button
                  onClick={async () => {
                    const res = await approveRestaurant(selectedRestaurant.id, approvalNotesText);
                    if (res.success) {
                      setIsApproveConfirmOpen(false);
                      setSelectedRestaurant(null);
                    } else {
                      alert(res.error);
                    }
                  }}
                  className="flex-1 py-2 bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold rounded-xl transition cursor-pointer border-none"
                >
                  Confirm Approval
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isRejectConfirmOpen && selectedRestaurant && (
          <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-slate-950/90 backdrop-blur-sm">
            <motion.div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl space-y-4">
              <h3 className="text-sm font-extrabold text-white">Reject Restaurant Application</h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                Please specify the reason for rejecting <strong className="text-white">"{selectedRestaurant.name}"</strong>. This reason will be displayed to the user upon login attempts.
              </p>
              <div>
                <label className="text-[9px] uppercase font-mono text-slate-500 font-bold block mb-1">Rejection Reason *</label>
                <textarea
                  value={rejectionReasonText}
                  onChange={(e) => setRejectionReasonText(e.target.value)}
                  placeholder="e.g. Invalid GSTIN registration details, unverified owner documentation..."
                  rows={3}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2 text-xs text-white outline-none focus:border-rose-500 transition-colors resize-none animate-none"
                />
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setIsRejectConfirmOpen(false)}
                  className="flex-1 py-2 bg-slate-850 hover:bg-slate-800 text-slate-400 rounded-xl font-bold transition cursor-pointer border-none"
                >
                  Cancel
                </button>
                <button
                  onClick={async () => {
                    if (!rejectionReasonText.trim()) {
                      alert("Please provide a rejection reason.");
                      return;
                    }
                    const res = await rejectRestaurant(selectedRestaurant.id, rejectionReasonText);
                    if (res.success) {
                      setIsRejectConfirmOpen(false);
                      setSelectedRestaurant(null);
                    } else {
                      alert(res.error);
                    }
                  }}
                  className="flex-1 py-2 bg-rose-500 hover:bg-rose-600 text-white font-bold rounded-xl transition cursor-pointer border-none"
                >
                  Confirm Rejection
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isSuspendConfirmOpen && selectedRestaurant && (
          <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-slate-950/90 backdrop-blur-sm">
            <motion.div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl space-y-4">
              <h3 className="text-sm font-extrabold text-white">Suspend Restaurant Tenant</h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                You are about to suspend <strong className="text-white">"{selectedRestaurant.name}"</strong>. This will block all logins and digital transactions immediately across all branches.
              </p>
              <div>
                <label className="text-[9px] uppercase font-mono text-slate-500 font-bold block mb-1">Suspension Reason *</label>
                <textarea
                  value={suspensionReasonText}
                  onChange={(e) => setSuspensionReasonText(e.target.value)}
                  placeholder="e.g. Non-payment of subscription dues, policy violations..."
                  rows={3}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2 text-xs text-white outline-none focus:border-red-500 transition-colors resize-none animate-none"
                />
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setIsSuspendConfirmOpen(false)}
                  className="flex-1 py-2 bg-slate-850 hover:bg-slate-800 text-slate-400 rounded-xl font-bold transition cursor-pointer border-none"
                >
                  Cancel
                </button>
                <button
                  onClick={async () => {
                    if (!suspensionReasonText.trim()) {
                      alert("Please provide a suspension reason.");
                      return;
                    }
                    const res = await suspendRestaurant(selectedRestaurant.id, suspensionReasonText);
                    if (res.success) {
                      setIsSuspendConfirmOpen(false);
                      setSelectedRestaurant(null);
                    } else {
                      alert(res.error);
                    }
                  }}
                  className="flex-1 py-2 bg-red-500 hover:bg-red-600 text-white font-bold rounded-xl transition cursor-pointer border-none"
                >
                  Confirm Suspension
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
