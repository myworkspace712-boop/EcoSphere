import React, { useState } from 'react';
import { 
  ShieldCheck, 
  Building2, 
  Package, 
  ShoppingBag, 
  Leaf, 
  Globe2, 
  AlertTriangle, 
  CheckCircle2, 
  Plus, 
  Trash2, 
  Edit3, 
  FileCheck, 
  Search, 
  TrendingUp, 
  ExternalLink,
  MapPin,
  X,
  Truck,
  RotateCw,
  Clock,
  Sparkles
} from 'lucide-react';
import { useApp, AdminTabType } from '../../context/AppContext';
import { Company, Product, Order, EcoCertification, ProductCategory } from '../../types';

export const AdminDashboard: React.FC = () => {
  const { 
    activeAdminTab, 
    setActiveAdminTab, 
    companies, 
    products, 
    orders, 
    auditLogs, 
    stats, 
    formatPrice, 
    addCompany, 
    updateCompanyAuditStatus, 
    addProduct, 
    updateProduct, 
    deleteProduct, 
    updateOrderStatus, 
    updateSubOrderStatus,
    runEcoAuditCheck,
    showToast
  } = useApp();

  const [selectedVendorFulfillmentId, setSelectedVendorFulfillmentId] = useState<string>('ALL');

  // Modals for admin creation
  const [isAddCompanyOpen, setIsAddCompanyOpen] = useState(false);
  const [isAddProductOpen, setIsAddProductOpen] = useState(false);
  const [isAuditModalOpen, setIsAuditModalOpen] = useState(false);
  const [selectedAuditCompanyId, setSelectedAuditCompanyId] = useState(companies[0]?.id || '');

  // Form states for adding US Company
  const [newCompanyName, setNewCompanyName] = useState('');
  const [newCompanyState, setNewCompanyState] = useState('Oregon');
  const [newCompanyCity, setNewCompanyCity] = useState('Portland');
  const [newCompanyFounders, setNewCompanyFounders] = useState('');
  const [newCompanyYear, setNewCompanyYear] = useState(2021);
  const [newCompanyTagline, setNewCompanyTagline] = useState('');
  const [newCompanyDescription, setNewCompanyDescription] = useState('');
  const [newCompanyStory, setNewCompanyStory] = useState('');
  const [newCompanyEin, setNewCompanyEin] = useState('EIN-93-8472910');
  const [newCompanyImage, setNewCompanyImage] = useState('https://images.unsplash.com/photo-1448375240586-882707db888b?w=800&fit=crop&q=80');

  // Form states for adding Product
  const [newProductName, setNewProductName] = useState('');
  const [newProductCompanyId, setNewProductCompanyId] = useState(companies[0]?.id || '');
  const [newProductPrice, setNewProductPrice] = useState(28);
  const [newProductCategory, setNewProductCategory] = useState<ProductCategory>('Home & Kitchen');
  const [newProductShortDesc, setNewProductShortDesc] = useState('');
  const [newProductDesc, setNewProductDesc] = useState('');
  const [newProductImage, setNewProductImage] = useState('https://images.unsplash.com/photo-1584269600464-37b1b58a9fe7?w=800&fit=crop&q=80');
  const [newProductPlasticSaved, setNewProductPlasticSaved] = useState(4.5);
  const [newProductCo2Offset, setNewProductCo2Offset] = useState(8.0);
  const [newProductStock, setNewProductStock] = useState(85);

  // Form states for audit
  const [auditInspector, setAuditInspector] = useState('Chief Regulatory Officer');
  const [auditNotes, setAuditNotes] = useState('Verified 100% sustainable supply chain & plastic-free packaging audit.');

  // Handle Add Company
  const handleCreateCompany = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCompanyName.trim()) return;

    addCompany({
      name: newCompanyName,
      slug: newCompanyName.toLowerCase().replace(/\s+/g, '-'),
      headquarters: `${newCompanyCity}, ${newCompanyState}`,
      state: newCompanyState,
      city: newCompanyCity,
      foundedYear: Number(newCompanyYear),
      founders: newCompanyFounders || 'Eco Entrepreneurs',
      tagline: newCompanyTagline || 'Authentic sustainable craftsmanship.',
      description: newCompanyDescription || 'Dedicated to ethical, zero-waste handcrafted products.',
      story: newCompanyStory || 'Started with a passion for preserving our natural biomes and eliminating toxic single-use items.',
      logo: 'https://images.unsplash.com/photo-1448375240586-882707db888b?w=200&h=200&fit=crop&q=80',
      coverImage: newCompanyImage,
      certifications: ['B-Corp Certified', 'Climate Neutral Certified', '100% Plastic Free'],
      auditStatus: 'VERIFIED_USA_ECO',
      auditScore: 97,
      usEinNumber: newCompanyEin,
      carbonNeutralSince: 2021,
      featured: true
    });

    setIsAddCompanyOpen(false);
    setNewCompanyName('');
    setNewCompanyTagline('');
    setNewCompanyDescription('');
  };

  // Handle Add Product
  const handleCreateProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProductName.trim()) return;

    const parentCompany = companies.find((c) => c.id === newProductCompanyId) || companies[0];

    addProduct({
      name: newProductName,
      companyId: parentCompany.id,
      companyName: parentCompany.name,
      price: Number(newProductPrice),
      category: newProductCategory,
      shortDescription: newProductShortDesc || 'Eco-certified sustainable handcrafted product.',
      description: newProductDesc || 'Engineered with renewable and post-consumer recycled materials, packaged plastic-free.',
      images: [newProductImage],
      rating: 5.0,
      reviewCount: 1,
      stock: Number(newProductStock),
      isAvailableWorldwide: true,
      certifications: ['B-Corp Certified', '100% Plastic Free'],
      ecoFeatures: ['100% Biodegradable', 'Zero Single-Use Plastic', 'Ethically Crafted'],
      materials: ['Organic Cotton', 'Recycled Aluminum', 'Compostable Plant Resin'],
      packagingType: '100% Recycled Kraft Paper',
      plasticSavedLbs: Number(newProductPlasticSaved),
      co2OffsetKg: Number(newProductCo2Offset),
      countryOfOrigin: 'USA',
      featured: true
    });

    setIsAddProductOpen(false);
    setNewProductName('');
    setNewProductShortDesc('');
    setNewProductDesc('');
  };

  // Handle Run Audit
  const handleRunAudit = (e: React.FormEvent) => {
    e.preventDefault();
    runEcoAuditCheck(selectedAuditCompanyId, auditInspector, auditNotes);
    setIsAuditModalOpen(false);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      
      {/* Admin Top Banner */}
      <div className="bg-forest-950 text-white rounded-3xl p-6 sm:p-8 border border-forest-900 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 bg-emerald-900/80 text-emerald-300 px-3 py-1 rounded-full text-xs font-semibold border border-emerald-700 mb-2">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>Master Governance Portal • Verified Entities & Worldwide Logistics</span>
          </div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold">
            EcoSphere Admin Dashboard
          </h1>
          <p className="text-xs text-stone-300 mt-1 max-w-xl">
            Real-time governance verifying 100% eco origin compliance, regulating global carbon-neutral parcels, and auditing third-party eco credentials.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => setIsAddCompanyOpen(true)}
            className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold px-3.5 py-2.5 rounded-xl transition flex items-center gap-1.5 shadow-md"
          >
            <Plus className="w-4 h-4" />
            <span>Add Eco Brand</span>
          </button>

          <button
            onClick={() => setIsAddProductOpen(true)}
            className="bg-forest-800 hover:bg-forest-700 text-white text-xs font-bold px-3.5 py-2.5 rounded-xl transition flex items-center gap-1.5 border border-forest-700"
          >
            <Plus className="w-4 h-4" />
            <span>Add Eco Product</span>
          </button>

          <button
            onClick={() => setIsAuditModalOpen(true)}
            className="bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold px-3.5 py-2.5 rounded-xl transition flex items-center gap-1.5 shadow-md"
          >
            <FileCheck className="w-4 h-4" />
            <span>Run Eco Audit</span>
          </button>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="flex items-center gap-2 border-b border-stone-200 pb-2 overflow-x-auto scrollbar-none">
        <button
          onClick={() => setActiveAdminTab('overview')}
          className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition flex items-center gap-2 whitespace-nowrap ${
            activeAdminTab === 'overview'
              ? 'bg-forest-900 text-white shadow-sm'
              : 'text-stone-600 hover:bg-stone-100'
          }`}
        >
          <TrendingUp className="w-4 h-4" />
          <span>Overview & Global Impact</span>
        </button>

        <button
          onClick={() => setActiveAdminTab('companies')}
          className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition flex items-center gap-2 whitespace-nowrap ${
            activeAdminTab === 'companies'
              ? 'bg-forest-900 text-white shadow-sm'
              : 'text-stone-600 hover:bg-stone-100'
          }`}
        >
          <Building2 className="w-4 h-4" />
          <span>Brands Management ({companies.length})</span>
        </button>

        <button
          onClick={() => setActiveAdminTab('products')}
          className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition flex items-center gap-2 whitespace-nowrap ${
            activeAdminTab === 'products'
              ? 'bg-forest-900 text-white shadow-sm'
              : 'text-stone-600 hover:bg-stone-100'
          }`}
        >
          <Package className="w-4 h-4" />
          <span>Catalog Products ({products.length})</span>
        </button>

        <button
          onClick={() => setActiveAdminTab('orders')}
          className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition flex items-center gap-2 whitespace-nowrap ${
            activeAdminTab === 'orders'
              ? 'bg-forest-900 text-white shadow-sm'
              : 'text-stone-600 hover:bg-stone-100'
          }`}
        >
          <Globe2 className="w-4 h-4" />
          <span>Worldwide Orders ({orders.length})</span>
        </button>

        <button
          onClick={() => setActiveAdminTab('compliance')}
          className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition flex items-center gap-2 whitespace-nowrap ${
            activeAdminTab === 'compliance'
              ? 'bg-forest-900 text-white shadow-sm'
              : 'text-stone-600 hover:bg-stone-100'
          }`}
        >
          <ShieldCheck className="w-4 h-4" />
          <span>Audits & Compliance ({auditLogs.length})</span>
        </button>
      </div>

      {/* TAB 1: OVERVIEW & IMPACT METRICS */}
      {activeAdminTab === 'overview' && (
        <div className="space-y-6">
          {/* Key KPI Stats Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm space-y-2">
              <div className="flex items-center justify-between text-stone-500 text-xs font-semibold">
                <span>Worldwide Sales</span>
                <Globe2 className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="text-2xl font-extrabold text-forest-950">
                {formatPrice(stats.totalRevenueUsd)}
              </div>
              <div className="text-[11px] text-emerald-800 font-medium">
                Shipped to {stats.countriesShippedTo} countries
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm space-y-2">
              <div className="flex items-center justify-between text-stone-500 text-xs font-semibold">
                <span>Verified Eco Brands</span>
                <Building2 className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="text-2xl font-extrabold text-forest-950">
                {stats.activeUsBrands}
              </div>
              <div className="text-[11px] text-emerald-800 font-medium">
                100% entity verified • Zero greenwashing
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm space-y-2">
              <div className="flex items-center justify-between text-stone-500 text-xs font-semibold">
                <span>Ocean Plastic Diverted</span>
                <Leaf className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="text-2xl font-extrabold text-forest-950">
                {(stats.plasticSavedLbsCumulative).toLocaleString()} <span className="text-sm font-normal text-stone-500">lbs</span>
              </div>
              <div className="text-[11px] text-emerald-800 font-medium">
                Zero single-use plastics allowed
              </div>
            </div>
          </div>

          {/* Compliance & Regional Dispatch Panels */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            
            {/* Eco Policy Enforcement Box */}
            <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-serif text-lg font-bold text-forest-950 flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-emerald-600" />
                  Eco Brand Policy Enforcement
                </h3>
                <span className="bg-emerald-100 text-emerald-800 text-[11px] font-bold px-2 py-0.5 rounded-full">
                  100% Enforced
                </span>
              </div>

              <p className="text-xs text-stone-600 leading-relaxed">
                Our automated compliance gateway inspects the legal domicile and registration of all seller applicants. Any seller whose operations or supply chain fall outside certified eco frameworks is prevented from listing.
              </p>

              <div className="space-y-2 pt-2 text-xs">
                <div className="p-3 bg-stone-50 rounded-xl border border-stone-200 flex items-center justify-between">
                  <div>
                    <strong className="text-stone-800 block">Active Verified Eco Companies:</strong>
                    <span className="text-stone-500">Blueland (NY), EarthHero (CO), Bureo (CA), Bee's Wrap (VT), etc.</span>
                  </div>
                  <span className="font-bold text-emerald-700">{companies.length} Active</span>
                </div>

                <div className="p-3 bg-stone-50 rounded-xl border border-stone-200 flex items-center justify-between">
                  <div>
                    <strong className="text-stone-800 block">Pending Vetting Applications:</strong>
                    <span className="text-stone-500">Awaiting third-party B-Corp or organic lab results</span>
                  </div>
                  <span className="font-bold text-amber-700">1 In Audit</span>
                </div>
              </div>
            </div>

            {/* Worldwide Delivery Map & Regions */}
            <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-serif text-lg font-bold text-forest-950 flex items-center gap-2">
                  <Globe2 className="w-5 h-5 text-emerald-600" />
                  Global Carbon-Neutral Dispatch Hubs
                </h3>
                <span className="text-xs text-stone-500">Live Carriers</span>
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between p-2.5 bg-emerald-50/60 rounded-xl border border-emerald-100">
                  <span className="font-semibold text-emerald-950">Europe & UK (DHL GoGreen, PostNL, Colissimo)</span>
                  <span className="font-bold text-emerald-800">4-7 Days Avg</span>
                </div>
                <div className="flex items-center justify-between p-2.5 bg-emerald-50/60 rounded-xl border border-emerald-100">
                  <span className="font-semibold text-emerald-950">Asia-Pacific (Japan Post, SingPost, AusPost)</span>
                  <span className="font-bold text-emerald-800">5-8 Days Avg</span>
                </div>
                <div className="flex items-center justify-between p-2.5 bg-emerald-50/60 rounded-xl border border-emerald-100">
                  <span className="font-semibold text-emerald-950">North America (USPS Ground Green, Canada Post)</span>
                  <span className="font-bold text-emerald-800">2-4 Days Avg</span>
                </div>
              </div>

              <div className="pt-2 text-[11px] text-stone-500">
                🌱 100% of transport CO₂ is automatically offset using certified Gold Standard renewable and marine seagrass credits.
              </div>
            </div>

          </div>
        </div>
      )}

      {/* TAB 2: US BRANDS MANAGEMENT */}
      {activeAdminTab === 'companies' && (
        <div className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden">
          <div className="p-5 border-b border-stone-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="font-serif text-lg font-bold text-forest-950">
                Listed Sustainable Companies
              </h3>
              <p className="text-xs text-stone-500">
                Strict directory of registered enterprises vetted for 100% eco compliance.
              </p>
            </div>

            <button
              onClick={() => setIsAddCompanyOpen(true)}
              className="bg-emerald-800 hover:bg-emerald-700 text-white text-xs font-bold px-3 py-2 rounded-xl transition flex items-center gap-1.5 self-start sm:self-auto"
            >
              <Plus className="w-4 h-4" />
              <span>Register New Eco Brand</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-stone-50 text-stone-500 border-b border-stone-200">
                <tr>
                  <th className="p-3.5 font-bold">Company / Brand</th>
                  <th className="p-3.5 font-bold">Location</th>
                  <th className="p-3.5 font-bold">Federal EIN</th>
                  <th className="p-3.5 font-bold">Eco Certifications</th>
                  <th className="p-3.5 font-bold">Audit Score</th>
                  <th className="p-3.5 font-bold">Status</th>
                  <th className="p-3.5 font-bold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {companies.map((company) => (
                  <tr key={company.id} className="hover:bg-stone-50/80 transition">
                    <td className="p-3.5 font-semibold text-stone-900 flex items-center gap-2">
                      <img src={company.coverImage} alt="" className="w-8 h-8 rounded-lg object-cover" />
                      <div>
                        <div>{company.name}</div>
                        <div className="text-[10px] text-stone-400">Est. {company.foundedYear}</div>
                      </div>
                    </td>
                    <td className="p-3.5 text-stone-600">
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-emerald-600" />
                        {company.headquarters}
                      </span>
                    </td>
                    <td className="p-3.5 font-mono text-[11px] text-stone-700">
                      {company.usEinNumber}
                    </td>
                    <td className="p-3.5">
                      <div className="flex flex-wrap gap-1 max-w-xs">
                        {company.certifications.slice(0, 2).map((cert, idx) => (
                          <span key={idx} className="bg-emerald-50 text-emerald-800 text-[10px] px-1.5 py-0.5 rounded border border-emerald-200">
                            {cert}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="p-3.5">
                      <span className="font-bold text-emerald-800">{company.auditScore}/100</span>
                    </td>
                    <td className="p-3.5">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        company.auditStatus === 'VERIFIED_USA_ECO'
                          ? 'bg-emerald-100 text-emerald-800'
                          : company.auditStatus === 'FLAGGED'
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}>
                        {company.auditStatus}
                      </span>
                    </td>
                    <td className="p-3.5 text-right space-x-1">
                      <button
                        onClick={() => updateCompanyAuditStatus(company.id, company.auditStatus === 'VERIFIED_USA_ECO' ? 'FLAGGED' : 'VERIFIED_USA_ECO', 'Status toggled by Admin')}
                        className="p-1 hover:bg-stone-200 rounded text-stone-600 text-[11px] font-semibold"
                        title="Toggle verification status"
                      >
                        Toggle Status
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: PRODUCTS CATALOG MANAGEMENT */}
      {activeAdminTab === 'products' && (
        <div className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden">
          <div className="p-5 border-b border-stone-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="font-serif text-lg font-bold text-forest-950">
                Eco-Friendly Products Catalog
              </h3>
              <p className="text-xs text-stone-500">
                Only certified sustainable products from verified eco companies are authorized.
              </p>
            </div>

            <button
              onClick={() => setIsAddProductOpen(true)}
              className="bg-emerald-800 hover:bg-emerald-700 text-white text-xs font-bold px-3 py-2 rounded-xl transition flex items-center gap-1.5 self-start sm:self-auto"
            >
              <Plus className="w-4 h-4" />
              <span>Add New Eco Product</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-stone-50 text-stone-500 border-b border-stone-200">
                <tr>
                  <th className="p-3.5 font-bold">Product Name</th>
                  <th className="p-3.5 font-bold">Brand Partner</th>
                  <th className="p-3.5 font-bold">Category</th>
                  <th className="p-3.5 font-bold">Price</th>
                  <th className="p-3.5 font-bold">Plastic Saved</th>
                  <th className="p-3.5 font-bold">Packaging Standard</th>
                  <th className="p-3.5 font-bold">Stock</th>
                  <th className="p-3.5 font-bold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {products.map((product) => (
                  <tr key={product.id} className="hover:bg-stone-50/80 transition">
                    <td className="p-3.5 font-semibold text-stone-900 flex items-center gap-2">
                      <img src={product.images[0]} alt="" className="w-8 h-8 rounded-lg object-cover" />
                      <span className="truncate max-w-xs">{product.name}</span>
                    </td>
                    <td className="p-3.5 text-emerald-800 font-semibold">
                      {product.companyName}
                    </td>
                    <td className="p-3.5 text-stone-600">
                      {product.category}
                    </td>
                    <td className="p-3.5 font-bold text-forest-950">
                      {formatPrice(product.price)}
                    </td>
                    <td className="p-3.5 text-emerald-700 font-medium">
                      {product.plasticSavedLbs} lbs
                    </td>
                    <td className="p-3.5 text-stone-600">
                      <span className="bg-stone-100 px-2 py-0.5 rounded text-[10px]">
                        {product.packagingType}
                      </span>
                    </td>
                    <td className="p-3.5 font-semibold">
                      {product.stock} units
                    </td>
                    <td className="p-3.5 text-right">
                      <button
                        onClick={() => deleteProduct(product.id)}
                        className="p-1 hover:text-rose-600 text-stone-400 rounded transition"
                        title="Delete product"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: WORLDWIDE ORDERS TRACKER */}
      {activeAdminTab === 'orders' && (() => {
        const vendorSubOrders =
          selectedVendorFulfillmentId === 'ALL'
            ? []
            : orders
                .flatMap((o) => o.subOrders || [])
                .filter((sub) => sub.vendorId === selectedVendorFulfillmentId);
        const activeVendorName =
          companies.find((c) => c.id === selectedVendorFulfillmentId)?.name || 'Selected Store';

        return (
        <div className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden">
          <div className="p-5 border-b border-stone-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <h3 className="font-serif text-lg font-bold text-forest-950">
                Worldwide Sustainable Orders &amp; Vendor Sub-Order Fulfillment
              </h3>
              <p className="text-xs text-stone-500">
                {selectedVendorFulfillmentId === 'ALL'
                  ? 'One parent Order ID per payment, automatically split into vendor sub-orders for each store.'
                  : `Vendor-isolated fulfillment view for ${activeVendorName}: showing only this shop's items and sub-orders.`}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <label className="text-[11px] font-bold text-stone-600">Shop View:</label>
              <select
                value={selectedVendorFulfillmentId}
                onChange={(e) => setSelectedVendorFulfillmentId(e.target.value)}
                className="bg-stone-50 text-xs font-semibold text-forest-950 px-3 py-1.5 rounded-xl border border-stone-200 outline-none cursor-pointer"
              >
                <option value="ALL">All Stores (Parent Orders + Split Sub-Orders)</option>
                {companies.map((comp) => (
                  <option key={comp.id} value={comp.id}>
                    {comp.name} (Vendor Only)
                  </option>
                ))}
              </select>
            </div>
          </div>

          {selectedVendorFulfillmentId === 'ALL' ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-stone-50 text-stone-500 border-b border-stone-200">
                  <tr>
                    <th className="p-3.5 font-bold">Parent Order / ID</th>
                    <th className="p-3.5 font-bold">Customer</th>
                    <th className="p-3.5 font-bold">Destination</th>
                    <th className="p-3.5 font-bold">Total Paid</th>
                    <th className="p-3.5 font-bold">Vendor Sub-Orders</th>
                    <th className="p-3.5 font-bold">Status</th>
                    <th className="p-3.5 font-bold text-right">Parent Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {orders.map((order) => (
                    <React.Fragment key={order.id}>
                      <tr className="hover:bg-stone-50/80 transition">
                        <td className="p-3.5 font-mono font-bold text-forest-950">
                          {order.orderNumber}
                          <div className="text-[10px] text-stone-500 font-normal">ID: {order.id}</div>
                          {order.paymentIntentId && (
                            <div className="text-[10px] text-emerald-700 font-normal">
                              TX: {order.paymentIntentId}
                            </div>
                          )}
                          <div className="text-[10px] text-stone-400 font-normal">{order.date}</div>
                        </td>
                        <td className="p-3.5 text-stone-800">
                          <div className="font-semibold">{order.customerName}</div>
                          <div className="text-[10px] text-stone-400">{order.customerEmail}</div>
                        </td>
                        <td className="p-3.5 text-stone-700">
                          <div className="font-medium flex items-center gap-1">
                            <Globe2 className="w-3.5 h-3.5 text-emerald-700" />
                            {order.destinationCity}, {order.destinationCountry}
                          </div>
                          <div className="text-[10px] text-stone-400 font-mono">{order.trackingNumber}</div>
                        </td>
                        <td className="p-3.5 font-bold text-emerald-900">
                          {formatPrice(order.total)}
                        </td>
                        <td className="p-3.5">
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                            {(order.subOrders || []).length}{' '}
                            {(order.subOrders || []).length === 1 ? 'Store' : 'Stores'}
                          </span>
                        </td>
                        <td className="p-3.5">
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            order.status === 'Delivered'
                              ? 'bg-emerald-100 text-emerald-800'
                              : order.status === 'Shipped Carbon-Neutral'
                              ? 'bg-blue-100 text-blue-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}>
                            {order.status}
                          </span>
                        </td>
                        <td className="p-3.5 text-right">
                          <select
                            value={order.status}
                            onChange={(e) => updateOrderStatus(order.id, e.target.value as Order['status'])}
                            className="bg-stone-50 text-[11px] p-1 rounded-lg border border-stone-200 outline-none cursor-pointer"
                          >
                            <option value="Processing">Processing</option>
                            <option value="Eco-Packed">Eco-Packed</option>
                            <option value="Shipped Carbon-Neutral">Shipped Carbon-Neutral</option>
                            <option value="Delivered">Delivered</option>
                          </select>
                        </td>
                      </tr>

                      {order.subOrders && order.subOrders.length > 0 && (
                        <tr className="bg-stone-50/70">
                          <td colSpan={7} className="px-4 py-3">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                              {order.subOrders.map((sub) => (
                                <div
                                  key={sub.id}
                                  className="bg-white rounded-xl p-3 border border-stone-200 space-y-2"
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <div>
                                      <div className="font-bold text-forest-950 text-xs">{sub.vendorName}</div>
                                      <div className="text-[10px] font-mono text-stone-500">
                                        {sub.subOrderNumber} • {sub.id}
                                      </div>
                                    </div>
                                    <select
                                      value={sub.status}
                                      onChange={(e) =>
                                        updateSubOrderStatus(sub.id, e.target.value as Order['status'], sub.vendorId)
                                      }
                                      className="bg-emerald-50/70 text-[11px] font-semibold text-emerald-950 p-1 rounded-lg border border-emerald-200 outline-none cursor-pointer"
                                    >
                                      <option value="Processing">Processing</option>
                                      <option value="Eco-Packed">Eco-Packed</option>
                                      <option value="Shipped Carbon-Neutral">Shipped Carbon-Neutral</option>
                                      <option value="Delivered">Delivered</option>
                                    </select>
                                  </div>
                                  <div className="text-[11px] text-stone-600 space-y-1">
                                    {sub.items.map((item) => (
                                      <div key={item.product.id} className="flex justify-between gap-2">
                                        <span className="truncate">
                                          {item.quantity}x {item.product.name}
                                        </span>
                                        <span className="font-semibold text-stone-800 shrink-0">
                                          {formatPrice(item.product.price * item.quantity)}
                                        </span>
                                      </div>
                                    ))}
                                  </div>
                                  <div className="pt-1.5 border-t border-stone-100 flex items-center justify-between text-[10px] text-stone-500">
                                    <span className="font-mono">{sub.trackingNumber}</span>
                                    <span className="font-bold text-emerald-800">
                                      Store Subtotal: {formatPrice(sub.subtotal)}
                                    </span>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="overflow-x-auto">
              {vendorSubOrders.length > 0 ? (
                <table className="w-full text-left text-xs">
                  <thead className="bg-emerald-50/70 text-emerald-950 border-b border-emerald-200">
                    <tr>
                      <th className="p-3.5 font-bold">Vendor Sub-Order</th>
                      <th className="p-3.5 font-bold">Customer &amp; Destination</th>
                      <th className="p-3.5 font-bold">{activeVendorName} Items Only</th>
                      <th className="p-3.5 font-bold">Vendor Subtotal</th>
                      <th className="p-3.5 font-bold">Status</th>
                      <th className="p-3.5 font-bold text-right">Shop Fulfillment</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {vendorSubOrders.map((sub) => (
                      <tr key={sub.id} className="hover:bg-stone-50/80 transition">
                        <td className="p-3.5 font-mono font-bold text-forest-950">
                          {sub.subOrderNumber}
                          <div className="text-[10px] text-stone-500 font-normal">Sub ID: {sub.id}</div>
                          <div className="text-[10px] text-stone-400 font-normal">
                            Parent: {sub.parentOrderId}
                          </div>
                        </td>
                        <td className="p-3.5 text-stone-700">
                          <div className="font-semibold text-stone-900">{sub.customerName}</div>
                          <div className="text-[10px] text-stone-500">
                            {sub.destinationCity}, {sub.destinationCountry}
                          </div>
                          <div className="text-[10px] text-stone-400 font-mono">{sub.trackingNumber}</div>
                        </td>
                        <td className="p-3.5 text-stone-700 space-y-1">
                          {sub.items.map((item) => (
                            <div key={item.product.id} className="flex items-center justify-between gap-2">
                              <span>
                                {item.quantity}x <strong>{item.product.name}</strong>
                              </span>
                            </div>
                          ))}
                        </td>
                        <td className="p-3.5 font-bold text-emerald-900">
                          {formatPrice(sub.subtotal)}
                        </td>
                        <td className="p-3.5">
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            sub.status === 'Delivered'
                              ? 'bg-emerald-100 text-emerald-800'
                              : sub.status === 'Shipped Carbon-Neutral'
                              ? 'bg-blue-100 text-blue-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}>
                            {sub.status}
                          </span>
                        </td>
                        <td className="p-3.5 text-right">
                          <select
                            value={sub.status}
                            onChange={(e) =>
                              updateSubOrderStatus(sub.id, e.target.value as Order['status'], sub.vendorId)
                            }
                            className="bg-stone-50 text-[11px] p-1 rounded-lg border border-stone-200 outline-none cursor-pointer"
                          >
                            <option value="Processing">Processing</option>
                            <option value="Eco-Packed">Eco-Packed</option>
                            <option value="Shipped Carbon-Neutral">Shipped Carbon-Neutral</option>
                            <option value="Delivered">Delivered</option>
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <div className="p-10 text-center text-xs text-stone-500">
                  No sub-orders found yet for <strong>{activeVendorName}</strong>.
                </div>
              )}
            </div>
          )}
        </div>
        );
      })()}

      {/* TAB 5: AUDITS & COMPLIANCE LOG */}
      {activeAdminTab === 'compliance' && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-stone-200 shadow-sm p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-serif text-lg font-bold text-forest-950 flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-emerald-600" />
                  Eco Compliance Audit Register
                </h3>
                <p className="text-xs text-stone-500">
                  Comprehensive audit logs checking legal incorporation, zero virgin plastic, and independent lab tests.
                </p>
              </div>

              <button
                onClick={() => setIsAuditModalOpen(true)}
                className="bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold px-3 py-2 rounded-xl transition flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>Trigger New Compliance Audit</span>
              </button>
            </div>

            <div className="space-y-3 pt-2">
              {auditLogs.map((log) => (
                <div key={log.id} className="p-4 rounded-xl border border-stone-200 bg-stone-50/60 space-y-2">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between text-xs gap-1">
                    <div className="font-bold text-stone-900 flex items-center gap-2">
                      <span>{log.companyName}</span>
                      <span className={`text-[10px] px-2 py-0.5 rounded-full ${
                        log.status === 'PASSED'
                          ? 'bg-emerald-100 text-emerald-800'
                          : log.status === 'FLAGGED'
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}>
                        {log.status} ({log.complianceRating}/100)
                      </span>
                    </div>
                    <span className="text-[11px] text-stone-400">{log.timestamp} • Inspector: {log.inspector}</span>
                  </div>

                  <p className="text-xs text-stone-600">
                    <strong>Check:</strong> {log.criteriaChecked}
                  </p>

                  <p className="text-xs text-stone-600 bg-white p-2 rounded-lg border border-stone-200">
                    <strong>Auditor Notes:</strong> {log.notes}
                  </p>

                  <div className="text-[10px] text-emerald-800 font-mono">
                    Evidence: {log.verificationEvidence}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* MODAL: ADD US COMPANY */}
      {isAddCompanyOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 sm:p-8 shadow-2xl border border-stone-200 space-y-4">
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <h3 className="font-serif text-xl font-bold text-forest-950 flex items-center gap-2">
                <Building2 className="w-5 h-5 text-emerald-700" />
                Register New Eco Brand
              </h3>
              <button onClick={() => setIsAddCompanyOpen(false)} className="text-stone-400 hover:text-stone-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateCompany} className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-stone-700 block mb-1">Company Name</label>
                <input
                  type="text"
                  required
                  value={newCompanyName}
                  onChange={(e) => setNewCompanyName(e.target.value)}
                  placeholder="e.g. Terra Roots"
                  className="w-full p-2 rounded-xl border border-stone-300 outline-none focus:border-emerald-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-stone-700 block mb-1">State / Region</label>
                  <select
                    value={newCompanyState}
                    onChange={(e) => setNewCompanyState(e.target.value)}
                    className="w-full p-2 rounded-xl border border-stone-300 outline-none bg-stone-50"
                  >
                    <option value="California">California</option>
                    <option value="Colorado">Colorado</option>
                    <option value="New York">New York</option>
                    <option value="Oregon">Oregon</option>
                    <option value="Vermont">Vermont</option>
                    <option value="Pennsylvania">Pennsylvania</option>
                    <option value="Ohio">Ohio</option>
                    <option value="Washington">Washington</option>
                  </select>
                </div>
                <div>
                  <label className="font-bold text-stone-700 block mb-1">City</label>
                  <input
                    type="text"
                    required
                    value={newCompanyCity}
                    onChange={(e) => setNewCompanyCity(e.target.value)}
                    placeholder="e.g. Portland"
                    className="w-full p-2 rounded-xl border border-stone-300 outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-stone-700 block mb-1">Registration Tax ID</label>
                  <input
                    type="text"
                    required
                    value={newCompanyEin}
                    onChange={(e) => setNewCompanyEin(e.target.value)}
                    className="w-full p-2 rounded-xl border border-stone-300 outline-none font-mono"
                  />
                </div>
                <div>
                  <label className="font-bold text-stone-700 block mb-1">Founders</label>
                  <input
                    type="text"
                    value={newCompanyFounders}
                    onChange={(e) => setNewCompanyFounders(e.target.value)}
                    placeholder="e.g. Maya Chen"
                    className="w-full p-2 rounded-xl border border-stone-300 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-stone-700 block mb-1">Mission Tagline</label>
                <input
                  type="text"
                  value={newCompanyTagline}
                  onChange={(e) => setNewCompanyTagline(e.target.value)}
                  placeholder="e.g. Handcrafted zero-waste living from sustainable forestry."
                  className="w-full p-2 rounded-xl border border-stone-300 outline-none"
                />
              </div>

              <div>
                <label className="font-bold text-stone-700 block mb-1">Brand Description</label>
                <textarea
                  rows={2}
                  value={newCompanyDescription}
                  onChange={(e) => setNewCompanyDescription(e.target.value)}
                  placeholder="Summary of products and eco certifications..."
                  className="w-full p-2 rounded-xl border border-stone-300 outline-none"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddCompanyOpen(false)}
                  className="px-4 py-2 rounded-xl text-stone-600 hover:bg-stone-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-forest-900 hover:bg-forest-800 text-white font-bold px-4 py-2 rounded-xl"
                >
                  Save & Verify Eco Brand
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: ADD PRODUCT */}
      {isAddProductOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 sm:p-8 shadow-2xl border border-stone-200 space-y-4">
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <h3 className="font-serif text-xl font-bold text-forest-950 flex items-center gap-2">
                <Package className="w-5 h-5 text-emerald-700" />
                Add New Certified Eco Product
              </h3>
              <button onClick={() => setIsAddProductOpen(false)} className="text-stone-400 hover:text-stone-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateProduct} className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-stone-700 block mb-1">Product Title</label>
                <input
                  type="text"
                  required
                  value={newProductName}
                  onChange={(e) => setNewProductName(e.target.value)}
                  placeholder="e.g. Organic Wool Dryer Balls (Set of 6)"
                  className="w-full p-2 rounded-xl border border-stone-300 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-stone-700 block mb-1">Verified Brand</label>
                  <select
                    value={newProductCompanyId}
                    onChange={(e) => setNewProductCompanyId(e.target.value)}
                    className="w-full p-2 rounded-xl border border-stone-300 outline-none bg-stone-50"
                  >
                    {companies.map((c) => (
                      <option key={c.id} value={c.id}>{c.name} ({c.state})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="font-bold text-stone-700 block mb-1">Category</label>
                  <select
                    value={newProductCategory}
                    onChange={(e) => setNewProductCategory(e.target.value as any)}
                    className="w-full p-2 rounded-xl border border-stone-300 outline-none bg-stone-50"
                  >
                    <option value="Home & Kitchen">Home & Kitchen</option>
                    <option value="Personal Care & Wellness">Personal Care & Wellness</option>
                    <option value="Apparel & Footwear">Apparel & Footwear</option>
                    <option value="Zero Waste Essentials">Zero Waste Essentials</option>
                    <option value="Eco Cleaning">Eco Cleaning</option>
                    <option value="Outdoor & Everyday">Outdoor & Everyday</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-stone-700 block mb-1">Price (USD)</label>
                  <input
                    type="number"
                    step="0.5"
                    required
                    value={newProductPrice}
                    onChange={(e) => setNewProductPrice(Number(e.target.value))}
                    className="w-full p-2 rounded-xl border border-stone-300 outline-none"
                  />
                </div>
                <div>
                  <label className="font-bold text-stone-700 block mb-1">Stock Units</label>
                  <input
                    type="number"
                    required
                    value={newProductStock}
                    onChange={(e) => setNewProductStock(Number(e.target.value))}
                    className="w-full p-2 rounded-xl border border-stone-300 outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-stone-700 block mb-1">Plastic Saved (lbs)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={newProductPlasticSaved}
                    onChange={(e) => setNewProductPlasticSaved(Number(e.target.value))}
                    className="w-full p-2 rounded-xl border border-stone-300 outline-none"
                  />
                </div>
                <div>
                  <label className="font-bold text-stone-700 block mb-1">CO₂ Averted (kg)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={newProductCo2Offset}
                    onChange={(e) => setNewProductCo2Offset(Number(e.target.value))}
                    className="w-full p-2 rounded-xl border border-stone-300 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-stone-700 block mb-1">Description</label>
                <textarea
                  rows={2}
                  value={newProductDesc}
                  onChange={(e) => setNewProductDesc(e.target.value)}
                  placeholder="Eco details, certifications, and materials..."
                  className="w-full p-2 rounded-xl border border-stone-300 outline-none"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddProductOpen(false)}
                  className="px-4 py-2 rounded-xl text-stone-600 hover:bg-stone-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-forest-900 hover:bg-forest-800 text-white font-bold px-4 py-2 rounded-xl"
                >
                  Publish to Worldwide Catalog
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: RUN AUDIT */}
      {isAuditModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-stone-200 space-y-4">
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <h3 className="font-serif text-xl font-bold text-forest-950 flex items-center gap-2">
                <FileCheck className="w-5 h-5 text-amber-600" />
                Run Strict Eco Compliance Audit
              </h3>
              <button onClick={() => setIsAuditModalOpen(false)} className="text-stone-400 hover:text-stone-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleRunAudit} className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-stone-700 block mb-1">Target Company</label>
                <select
                  value={selectedAuditCompanyId}
                  onChange={(e) => setSelectedAuditCompanyId(e.target.value)}
                  className="w-full p-2 rounded-xl border border-stone-300 outline-none bg-stone-50"
                >
                  {companies.map((c) => (
                    <option key={c.id} value={c.id}>{c.name} ({c.state})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-bold text-stone-700 block mb-1">Auditor / Inspector Title</label>
                <input
                  type="text"
                  value={auditInspector}
                  onChange={(e) => setAuditInspector(e.target.value)}
                  className="w-full p-2 rounded-xl border border-stone-300 outline-none"
                />
              </div>

              <div>
                <label className="font-bold text-stone-700 block mb-1">Audit Findings & Notes</label>
                <textarea
                  rows={3}
                  value={auditNotes}
                  onChange={(e) => setAuditNotes(e.target.value)}
                  className="w-full p-2 rounded-xl border border-stone-300 outline-none"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAuditModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-stone-600 hover:bg-stone-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-amber-600 hover:bg-amber-500 text-white font-bold px-4 py-2 rounded-xl"
                >
                  Execute Audit Check
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
