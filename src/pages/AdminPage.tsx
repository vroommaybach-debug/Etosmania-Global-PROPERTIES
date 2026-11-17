import React, { useState, useRef, useEffect } from 'react';
import {
  Plus,
  Trash2,
  Building2,
  Calendar,
  RotateCcw,
  Lock,
  CheckCircle2,
  Edit3,
  Upload,
  Camera,
  Link as LinkIcon,
  Save,
  X,
  Briefcase,
  Users,
  Settings,
  Layers,
  CloudUpload,
  Image as ImageIcon,
} from 'lucide-react';
import { useData } from '../context/DataContext';
import { verifyAdminPasscode } from '../utils/adminAuth';
import {
  LocationArea,
  PropertyType,
  Property,
  DevelopmentProject,
  ServiceItem,
  CoOwnershipAsset,
} from '../types';
import {
  compressImageFileToDataUrl,
  isValidImageSource,
  normalizeExternalImageUrl,
  ImageOrientationCategory,
} from '../utils/imageUpload';
import { SafeImage } from '../components/common/SafeImage';

type AdminTab =
  | 'properties'
  | 'developments'
  | 'coownership'
  | 'services'
  | 'cms'
  | 'leads';

export const AdminPage: React.FC = () => {
  const {
    properties,
    developments,
    services,
    coOwnershipAssets,
    siteConfig,
    bookings,
    inquiries,
    lastSyncedAt,
    isPushingLive,
    addProperty,
    updateProperty,
    deleteProperty,
    addDevelopment,
    updateDevelopment,
    deleteDevelopment,
    addService,
    updateService,
    deleteService,
    addCoOwnershipAsset,
    updateCoOwnershipAsset,
    deleteCoOwnershipAsset,
    updateSiteConfig,
    pushAllToLive,
    updateBookingStatus,
    resetDemoData,
  } = useData();

  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [passcode, setPasscode] = useState('');
  const [authError, setAuthError] = useState('');
  const [activeTab, setActiveTab] = useState<AdminTab>('properties');
  const [statusBanner, setStatusBanner] = useState<string>('');

  // Track detected orientation for uploaded thumbnails (Housing, Portrait, Landscape)
  const [detectedOrientations, setDetectedOrientations] = useState<
    Record<string, { category: ImageOrientationCategory; aspectLabel: string }>
  >({});

  // =========================================================================
  // 1. PROPERTY EDITOR STATE (CREATE OR EDIT)
  // =========================================================================
  const [editingPropertyId, setEditingPropertyId] = useState<string | null>(null);
  const [propTitle, setPropTitle] = useState('');
  const [propPrice, setPropPrice] = useState('');
  const [propLocation, setPropLocation] = useState('Lekki–Ajah Corridor, Ajah, Lagos');
  const [propArea, setPropArea] = useState<LocationArea>('Ajah');
  const [propType, setPropType] = useState<PropertyType>('Residential');
  const [propBeds, setPropBeds] = useState('4');
  const [propBaths, setPropBaths] = useState('5');
  const [propSqm, setPropSqm] = useState('500');
  const [propDesc, setPropDesc] = useState('');
  const [propImages, setPropImages] = useState<string[]>([
    'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1400&q=80',
  ]);
  const [newImageUrl, setNewImageUrl] = useState('');
  const [isUploadingImage, setIsUploadingImage] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);

  // =========================================================================
  // 2. DEVELOPMENT EDITOR STATE
  // =========================================================================
  const [editingDevId, setEditingDevId] = useState<string | null>(null);
  const [devName, setDevName] = useState('');
  const [devTagline, setDevTagline] = useState('');
  const [devLocation, setDevLocation] = useState('Lekki–Ajah Corridor, Ajah, Lagos');
  const [devStartingPrice, setDevStartingPrice] = useState('₦88,000,000');
  const [devCompletion, setDevCompletion] = useState('Q4 2025');
  const [devStatus, setDevStatus] = useState<'Ongoing' | 'Completed' | 'Upcoming'>('Ongoing');
  const [devTotalUnits, setDevTotalUnits] = useState('24');
  const [devAvailableUnits, setDevAvailableUnits] = useState('8');
  const [devHeroImage, setDevHeroImage] = useState(
    'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1600&q=85'
  );
  const [devDesc, setDevDesc] = useState('');

  // =========================================================================
  // 3. CO-OWNERSHIP EDITOR STATE
  // =========================================================================
  const [editingCoId, setEditingCoId] = useState<string | null>(null);
  const [coTitle, setCoTitle] = useState('');
  const [coLocation, setCoLocation] = useState('Ajah, Lekki Corridor, Lagos');
  const [coTotalValue, setCoTotalValue] = useState('₦180,000,000');
  const [coPricePerSlot, setCoPricePerSlot] = useState('₦9,000,000');
  const [coTotalSlots, setCoTotalSlots] = useState('20');
  const [coAvailableSlots, setCoAvailableSlots] = useState('6');
  const [coProjectedYield, setCoProjectedYield] = useState('19.5% p.a. Rental Yield');
  const [coMinimumHold, setCoMinimumHold] = useState('18 Months');
  const [coImage, setCoImage] = useState(
    'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1200&q=85'
  );

  // =========================================================================
  // 4. SERVICE PILLAR EDITOR STATE
  // =========================================================================
  const [editingServiceId, setEditingServiceId] = useState<string | null>(null);
  const [srvNumber, setSrvNumber] = useState('09');
  const [srvTitle, setSrvTitle] = useState('');
  const [srvShortDesc, setSrvShortDesc] = useState('');
  const [srvDescription, setSrvDescription] = useState('');
  const [srvCtaText, setSrvCtaText] = useState('Consult an Advisor');

  // =========================================================================
  // 5. SITE & HERO CMS STATE (SYNCED WITH REAL-TIME SITECONFIG)
  // =========================================================================
  const [cmsConfig, setCmsConfig] = useState(siteConfig);

  useEffect(() => {
    setCmsConfig(siteConfig);
  }, [siteConfig]);

  const showToast = (msg: string) => {
    setStatusBanner(msg);
    setTimeout(() => setStatusBanner(''), 4500);
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (verifyAdminPasscode(passcode)) {
      setIsAuthenticated(true);
      setAuthError('');
    } else {
      setAuthError('Invalid passcode. Hint: ETOSMANIA2025');
    }
  };

  const handlePushAllLive = async () => {
    const ok = await pushAllToLive();
    if (ok) {
      showToast('All properties, photos & hero settings pushed live to all users!');
    } else {
      showToast('Push completed locally; verify cloud connection.');
    }
  };

  // Multi-file & Single-file Upload / Camera / Link Handlers
  const handlePropertyFilesUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;
    setIsUploadingImage(true);
    try {
      const files: File[] = Array.from(fileList);
      const uploadedUrls: string[] = [];
      for (const file of files) {
        const compressedDataUrl = await compressImageFileToDataUrl(file);
        uploadedUrls.push(compressedDataUrl);
      }

      // Replace default Unsplash placeholder if untouched, or prepend new computer uploads as Cover
      const isDefaultOnly =
        propImages.length === 1 &&
        propImages[0].includes('photo-1600596542815-ffad4c1539a9') &&
        !editingPropertyId;

      const updatedList = isDefaultOnly ? uploadedUrls : [...uploadedUrls, ...propImages];
      setPropImages(updatedList);

      // If currently editing an existing property, immediately push the new photo to Firestore!
      if (editingPropertyId) {
        const existing = properties.find((p) => p.id === editingPropertyId);
        if (existing) {
          await updateProperty({
            ...existing,
            images: updatedList,
          });
          showToast(
            `Uploaded ${uploadedUrls.length} photo(s) & pushed live to ${editingPropertyId}!`
          );
          return;
        }
      }

      showToast(
        `Uploaded & optimized ${uploadedUrls.length} photo(s)! Click "Publish & Push Live" below.`
      );
    } catch (err) {
      console.error(err);
      showToast('Could not process image file. Please select a JPG, PNG, or WEBP image.');
    } finally {
      setIsUploadingImage(false);
      e.target.value = '';
    }
  };

  const handleSingleFileUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    onSuccessUrl: (dataUrl: string) => Promise<void> | void
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingImage(true);
    try {
      const compressedDataUrl = await compressImageFileToDataUrl(file);
      await onSuccessUrl(compressedDataUrl);
    } catch (err) {
      console.error(err);
      showToast('Could not process image file.');
    } finally {
      setIsUploadingImage(false);
      e.target.value = '';
    }
  };

  const handleAddImageUrl = async () => {
    if (!isValidImageSource(newImageUrl)) {
      showToast('Please enter a valid image URL (https://...)');
      return;
    }
    const normalized = normalizeExternalImageUrl(newImageUrl.trim());
    const updatedList = [normalized, ...propImages];
    setPropImages(updatedList);
    setNewImageUrl('');

    if (editingPropertyId) {
      const existing = properties.find((p) => p.id === editingPropertyId);
      if (existing) {
        await updateProperty({
          ...existing,
          images: updatedList,
        });
        showToast(`Added image link & pushed live to ${editingPropertyId}!`);
        return;
      }
    }
    showToast('Added image link to property gallery.');
  };

  // Property Submit (Add or Update + Push Live)
  const handleSaveProperty = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericPrice = Number(propPrice.replace(/[^0-9]/g, '')) || 50000000;
    const cleanedImages =
      propImages.length > 0
        ? propImages
        : [
            'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1400&q=80',
          ];

    try {
      if (editingPropertyId) {
        const existing = properties.find((p) => p.id === editingPropertyId);
        if (existing) {
          await updateProperty({
            ...existing,
            title: propTitle,
            price: numericPrice,
            priceFormatted: `₦${numericPrice.toLocaleString()}`,
            location: propLocation,
            area: propArea,
            type: propType,
            bedrooms: Number(propBeds) || 0,
            bathrooms: Number(propBaths) || 0,
            sqm: Number(propSqm) || 500,
            description: propDesc,
            images: cleanedImages,
          });
          showToast(`Updated & pushed property ${editingPropertyId} live to website!`);
        }
      } else {
        await addProperty({
          title: propTitle,
          price: numericPrice,
          priceFormatted: `₦${numericPrice.toLocaleString()}`,
          location: propLocation,
          area: propArea,
          type: propType,
          status: 'Available',
          bedrooms: Number(propBeds) || 0,
          bathrooms: Number(propBaths) || 0,
          sqm: Number(propSqm) || 500,
          featured: true,
          isNew: true,
          description:
            propDesc ||
            'Verified property with clean title offered by Etosmania Global Properties Investment Limited.',
          amenities: [
            'Governor’s Consent / C of O Verified',
            '24/7 Estate Security',
            'Paved Road Network',
            'Instant Allocation',
          ],
          images: cleanedImages,
          coordinates: { lat: 6.4698, lng: 3.5852 },
          agent: {
            name: 'Etosmania Advisory Desk',
            role: 'Senior Property Consultant',
            phone: '+234 913 845 3949',
            whatsapp: '2349138453949',
            avatar:
              'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=400&q=80',
          },
        });
        showToast('Published & pushed new property listing live to all users!');
      }
      resetPropertyForm();
    } catch {
      showToast('Saved locally; cloud push encountered a size or network issue.');
    }
  };

  const startEditProperty = (p: Property) => {
    setEditingPropertyId(p.id);
    setPropTitle(p.title);
    setPropPrice(String(p.price));
    setPropLocation(p.location);
    setPropArea(p.area);
    setPropType(p.type);
    setPropBeds(String(p.bedrooms));
    setPropBaths(String(p.bathrooms));
    setPropSqm(String(p.sqm));
    setPropDesc(p.description);
    setPropImages(p.images || []);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const resetPropertyForm = () => {
    setEditingPropertyId(null);
    setPropTitle('');
    setPropPrice('');
    setPropLocation('Lekki–Ajah Corridor, Ajah, Lagos');
    setPropArea('Ajah');
    setPropType('Residential');
    setPropBeds('4');
    setPropBaths('5');
    setPropSqm('500');
    setPropDesc('');
    setPropImages([
      'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1400&q=80',
    ]);
  };

  // Development Submit
  const handleSaveDevelopment = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingDevId) {
        const existing = developments.find((d) => d.id === editingDevId);
        if (existing) {
          await updateDevelopment({
            ...existing,
            name: devName,
            tagline: devTagline,
            location: devLocation,
            startingPrice: devStartingPrice,
            completionDate: devCompletion,
            status: devStatus,
            totalUnits: Number(devTotalUnits) || 20,
            availableUnits: Number(devAvailableUnits) || 5,
            heroImage: devHeroImage,
            gallery: [devHeroImage, ...(existing.gallery?.slice(1) || [])],
            description: devDesc,
          });
          showToast(`Updated & pushed development ${editingDevId} live!`);
        }
      } else {
        await addDevelopment({
          name: devName,
          tagline: devTagline || 'Sustainable Community-Centered Estate',
          location: devLocation,
          startingPrice: devStartingPrice,
          completionDate: devCompletion,
          status: devStatus,
          totalUnits: Number(devTotalUnits) || 20,
          availableUnits: Number(devAvailableUnits) || 5,
          heroImage: devHeroImage,
          gallery: [devHeroImage],
          description: devDesc,
          highlights: [
            'Governor’s Consent / C of O Verified',
            'Flexible 6–12 Months Milestone Payment Plan',
            'Paved Roads, Solar Street Lighting & 24/7 Security',
          ],
        });
        showToast('Published & pushed new Estate Development live!');
      }
      setEditingDevId(null);
      setDevName('');
      setDevTagline('');
      setDevDesc('');
    } catch {
      showToast('Saved locally; verify connection for cloud push.');
    }
  };

  const startEditDev = (d: DevelopmentProject) => {
    setEditingDevId(d.id);
    setDevName(d.name);
    setDevTagline(d.tagline);
    setDevLocation(d.location);
    setDevStartingPrice(d.startingPrice);
    setDevCompletion(d.completionDate);
    setDevStatus(d.status);
    setDevTotalUnits(String(d.totalUnits));
    setDevAvailableUnits(String(d.availableUnits));
    setDevHeroImage(d.heroImage);
    setDevDesc(d.description);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Co-Ownership Submit
  const handleSaveCoOwnership = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingCoId) {
        const existing = coOwnershipAssets.find((c) => c.id === editingCoId);
        if (existing) {
          await updateCoOwnershipAsset({
            ...existing,
            title: coTitle,
            location: coLocation,
            totalValue: coTotalValue,
            pricePerSlot: coPricePerSlot,
            totalSlots: Number(coTotalSlots) || 20,
            availableSlots: Number(coAvailableSlots) || 5,
            projectedYield: coProjectedYield,
            minimumHold: coMinimumHold,
            image: coImage,
          });
          showToast(`Updated & pushed Co-Ownership Pool ${editingCoId} live!`);
        }
      } else {
        await addCoOwnershipAsset({
          title: coTitle,
          location: coLocation,
          totalValue: coTotalValue,
          pricePerSlot: coPricePerSlot,
          totalSlots: Number(coTotalSlots) || 20,
          availableSlots: Number(coAvailableSlots) || 5,
          projectedYield: coProjectedYield,
          appreciationTarget: '+32% in 24 Months',
          minimumHold: coMinimumHold,
          status: 'Open for Subscription',
          image: coImage,
          highlights: [
            'Registered Co-Ownership Deed & Slot Certificate',
            'Audited Rental Dividend Payouts',
            'Managed 100% by Etosmania Property Management',
          ],
        });
        showToast('Published & pushed new Co-Ownership Asset Pool live!');
      }
      setEditingCoId(null);
      setCoTitle('');
    } catch {
      showToast('Saved locally; verify connection for cloud push.');
    }
  };

  const startEditCo = (c: CoOwnershipAsset) => {
    setEditingCoId(c.id);
    setCoTitle(c.title);
    setCoLocation(c.location);
    setCoTotalValue(c.totalValue);
    setCoPricePerSlot(c.pricePerSlot);
    setCoTotalSlots(String(c.totalSlots));
    setCoAvailableSlots(String(c.availableSlots));
    setCoProjectedYield(c.projectedYield);
    setCoMinimumHold(c.minimumHold);
    setCoImage(c.image);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Service Submit
  const handleSaveService = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingServiceId) {
        const existing = services.find((s) => s.id === editingServiceId);
        if (existing) {
          await updateService({
            ...existing,
            number: srvNumber,
            title: srvTitle,
            shortDesc: srvShortDesc,
            description: srvDescription,
            ctaText: srvCtaText,
          });
          showToast(`Updated & pushed Service Pillar: ${srvTitle} live!`);
        }
      } else {
        await addService({
          number: srvNumber,
          title: srvTitle,
          shortDesc: srvShortDesc,
          description: srvDescription,
          iconName: 'Compass',
          deliverables: [
            'Verified Documentation & Advisory',
            'Dedicated Relationship Officer',
            'Milestone Reporting',
          ],
          ctaText: srvCtaText,
          whatsappPrompt: `Hello Etosmania Global Properties, I would like to inquire about ${srvTitle}.`,
        });
        showToast(`Published & pushed Service Pillar: ${srvTitle} live!`);
      }
      setEditingServiceId(null);
      setSrvTitle('');
      setSrvShortDesc('');
      setSrvDescription('');
    } catch {
      showToast('Saved locally; verify connection for cloud push.');
    }
  };

  const startEditService = (s: ServiceItem) => {
    setEditingServiceId(s.id);
    setSrvNumber(s.number);
    setSrvTitle(s.title);
    setSrvShortDesc(s.shortDesc);
    setSrvDescription(s.description);
    setSrvCtaText(s.ctaText);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveSiteConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await updateSiteConfig(cmsConfig);
      showToast('Pushed Global Website & Hero Settings live to all users!');
    } catch {
      showToast('Saved locally; verify connection for cloud push.');
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center p-4 bg-[#F8FAFC]">
        <div className="bg-white rounded-3xl p-8 max-w-md w-full border border-slate-200 shadow-2xl space-y-6">
          <div className="w-12 h-12 rounded-2xl bg-[#0A1D42] text-[#FACC15] flex items-center justify-center">
            <Lock className="w-6 h-6" />
          </div>
          <div>
            <h1 className="font-serif-luxury text-2xl font-bold text-[#07142B]">
              Etosmania Executive CMS Portal
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Enter your executive passcode to manage properties, co-ownership pools, developments,
              services, hero styles, and client inquiries.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Executive Passcode
              </label>
              <input
                type="password"
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder="Enter passcode (ETOSMANIA2025)"
                className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#0A1D42]"
              />
              {authError && <p className="text-xs text-red-600 mt-1.5 font-medium">{authError}</p>}
            </div>

            <button
              type="submit"
              className="w-full py-3.5 rounded-xl bg-[#0A1D42] hover:bg-[#07142B] text-[#FACC15] font-bold text-xs uppercase tracking-wider cursor-pointer"
            >
              Unlock CMS Dashboard
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-24">
      {/* Header */}
      <div className="bg-[#07142B] text-white py-10 border-b-4 border-[#FACC15]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <span className="text-xs font-mono-tech uppercase tracking-widest text-[#FACC15]">
                Full-Website Content Management System
              </span>
              {lastSyncedAt && (
                <span className="text-[11px] font-mono-tech text-emerald-300 bg-emerald-950/80 border border-emerald-500/30 px-2.5 py-0.5 rounded">
                  Live Cloud Sync: {lastSyncedAt}
                </span>
              )}
            </div>
            <h1 className="font-serif-luxury text-3xl font-bold mt-1">
              Etosmania Global Properties CMS
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {statusBanner && (
              <span className="px-3.5 py-2 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-xs font-bold flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{statusBanner}</span>
              </span>
            )}

            <button
              type="button"
              onClick={handlePushAllLive}
              disabled={isPushingLive}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#FACC15] hover:bg-[#EAB308] text-[#07142B] text-xs font-extrabold uppercase tracking-wider shadow-lg transition-all cursor-pointer disabled:opacity-60"
            >
              <CloudUpload className="w-4 h-4" />
              <span>{isPushingLive ? 'Pushing Live...' : 'Push All Changes Live'}</span>
            </button>

            <button
              type="button"
              onClick={resetDemoData}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold text-white cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 text-[#FACC15]" />
              <span>Reset Default Data</span>
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Smart Image Orientation & Real-Time Cloud Sync Info Strip */}
        <div className="bg-white rounded-2xl p-4 border border-slate-200 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-600 shadow-2xs">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#0A1D42] text-[#FACC15] flex items-center justify-center shrink-0">
              <ImageIcon className="w-4 h-4" />
            </div>
            <div>
              <p className="font-bold text-[#07142B]">
                Smart Image Framing Active (Housing • Portrait • Landscape)
              </p>
              <p className="text-slate-500">
                Upload photos directly from your computer or phone. Portrait (vertical) photos are
                automatically framed uncropped; Landscape &amp; Housing photos fit cards and heroes
                seamlessly.
              </p>
            </div>
          </div>
          <span className="font-mono-tech text-[11px] font-bold text-[#0A1D42]">
            Domain: etosmaniaglobalproperties.online
          </span>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-4">
          {[
            {
              id: 'properties',
              label: `Properties (${properties.length})`,
              icon: Building2,
            },
            {
              id: 'coownership',
              label: `Co-Ownership (${coOwnershipAssets.length})`,
              icon: Users,
            },
            {
              id: 'developments',
              label: `Developments (${developments.length})`,
              icon: Layers,
            },
            {
              id: 'services',
              label: `Services (${services.length})`,
              icon: Briefcase,
            },
            {
              id: 'cms',
              label: 'Hero & Site Settings',
              icon: Settings,
            },
            {
              id: 'leads',
              label: `Bookings & Leads (${bookings.length + inquiries.length})`,
              icon: Calendar,
            },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as AdminTab)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  active
                    ? 'bg-[#0A1D42] text-[#FACC15] shadow-md'
                    : 'bg-white text-slate-700 border border-slate-200 hover:bg-blue-50'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* =====================================================================
            TAB 1: PROPERTIES MANAGER (ADD, EDIT, DELETE, UPLOAD, CAMERA, LINK)
        ====================================================================== */}
        {activeTab === 'properties' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <form
              onSubmit={handleSaveProperty}
              className="lg:col-span-5 bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4 h-fit"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-serif-luxury text-xl font-bold text-[#07142B] flex items-center gap-2">
                  {editingPropertyId ? (
                    <>
                      <Edit3 className="w-5 h-5 text-[#EAB308]" />
                      <span>Edit Property ({editingPropertyId})</span>
                    </>
                  ) : (
                    <>
                      <Plus className="w-5 h-5 text-[#0A1D42]" />
                      <span>Add New Property / Land</span>
                    </>
                  )}
                </h3>
                {editingPropertyId && (
                  <button
                    type="button"
                    onClick={resetPropertyForm}
                    className="text-xs font-bold text-slate-500 hover:text-red-600 flex items-center gap-1 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                    Cancel Edit
                  </button>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Property Title *
                </label>
                <input
                  type="text"
                  required
                  value={propTitle}
                  onChange={(e) => setPropTitle(e.target.value)}
                  placeholder="e.g. 4-Bedroom Detached Duplex in Egbeda"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Price in NGN (₦) *
                  </label>
                  <input
                    type="number"
                    required
                    value={propPrice}
                    onChange={(e) => setPropPrice(e.target.value)}
                    placeholder="115000000"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Category</label>
                  <select
                    value={propType}
                    onChange={(e) => setPropType(e.target.value as PropertyType)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
                  >
                    <option value="Residential">Residential</option>
                    <option value="Land">Land</option>
                    <option value="Co-Ownership">Co-Ownership</option>
                    <option value="Commercial">Commercial</option>
                    <option value="Investment">Investment</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Lagos Corridor
                  </label>
                  <select
                    value={propArea}
                    onChange={(e) => setPropArea(e.target.value as LocationArea)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
                  >
                    <option value="Ajah">Ajah</option>
                    <option value="Lekki">Lekki</option>
                    <option value="Egbeda">Egbeda</option>
                    <option value="Akowonjo">Akowonjo</option>
                    <option value="Agbara">Agbara</option>
                    <option value="Ibeju-Lekki">Ibeju-Lekki</option>
                    <option value="Epe">Epe</option>
                    <option value="Victoria Island">Victoria Island</option>
                    <option value="Ikoyi">Ikoyi</option>
                    <option value="Ikeja GRA">Ikeja GRA</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Size (SQM)
                  </label>
                  <input
                    type="number"
                    value={propSqm}
                    onChange={(e) => setPropSqm(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Bedrooms</label>
                  <input
                    type="number"
                    value={propBeds}
                    onChange={(e) => setPropBeds(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Bathrooms</label>
                  <input
                    type="number"
                    value={propBaths}
                    onChange={(e) => setPropBaths(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Full Address / Axis *
                </label>
                <input
                  type="text"
                  required
                  value={propLocation}
                  onChange={(e) => setPropLocation(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>

              {/* Multi-Source Photo Manager: Computer File Upload, Camera Capture, or Image URL */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-bold text-[#07142B]">
                    Property Photos (Housing, Portrait &amp; Landscape Supported)
                  </label>
                  <span className="text-[10px] font-mono-tech text-[#0A1D42] font-bold">
                    {propImages.length} Photo{propImages.length === 1 ? '' : 's'}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {/* Hidden Computer / Device Multi-File Upload Input */}
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={handlePropertyFilesUpload}
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isUploadingImage}
                    className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-[#0A1D42] hover:bg-[#07142B] text-xs font-bold text-[#FACC15] cursor-pointer shadow-xs"
                  >
                    <Upload className="w-3.5 h-3.5 text-[#FACC15]" />
                    <span>{isUploadingImage ? 'Uploading...' : 'Choose from Computer'}</span>
                  </button>

                  {/* Hidden Camera Capture Input */}
                  <input
                    ref={cameraInputRef}
                    type="file"
                    accept="image/*"
                    capture="environment"
                    className="hidden"
                    onChange={handlePropertyFilesUpload}
                  />
                  <button
                    type="button"
                    onClick={() => cameraInputRef.current?.click()}
                    disabled={isUploadingImage}
                    className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-white border border-slate-200 hover:border-[#0A1D42] text-xs font-bold text-[#07142B] cursor-pointer"
                  >
                    <Camera className="w-3.5 h-3.5 text-[#EAB308]" />
                    <span>Take Camera Photo</span>
                  </button>
                </div>

                {/* Add Image Link */}
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <LinkIcon className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={newImageUrl}
                      onChange={(e) => setNewImageUrl(e.target.value)}
                      placeholder="Or paste image URL (Google Drive, Unsplash, Web...)"
                      className="w-full pl-8 pr-3 py-2 rounded-xl bg-white border border-slate-200 text-xs"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleAddImageUrl}
                    className="px-3 py-2 rounded-xl bg-[#0A1D42] text-[#FACC15] text-xs font-bold cursor-pointer"
                  >
                    Add Link
                  </button>
                </div>

                {/* Thumbnails Preview with Orientation Detection Badge */}
                {propImages.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-1">
                    {propImages.map((img, idx) => {
                      const orient = detectedOrientations[img];
                      return (
                        <div
                          key={`${idx}-${img.slice(0, 24)}`}
                          className="relative group aspect-[4/3] rounded-xl overflow-hidden border border-slate-200 bg-[#07142B]"
                        >
                          <SafeImage
                            src={img}
                            alt={`Preview ${idx + 1}`}
                            className="w-full h-full object-cover"
                            onOrientationDetected={(info) => {
                              setDetectedOrientations((prev) =>
                                prev[img]?.category === info.category
                                  ? prev
                                  : {
                                      ...prev,
                                      [img]: {
                                        category: info.category,
                                        aspectLabel: info.aspectLabel,
                                      },
                                    }
                              );
                            }}
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setPropImages((prev) => prev.filter((_, i) => i !== idx))
                            }
                            className="absolute top-1.5 right-1.5 z-20 w-6 h-6 rounded-full bg-red-600 text-white flex items-center justify-center opacity-95 hover:opacity-100 cursor-pointer"
                            title="Remove photo"
                          >
                            <X className="w-3 h-3" />
                          </button>

                          <div className="absolute bottom-1 left-1 right-1 z-20 flex items-center justify-between gap-1">
                            {idx === 0 ? (
                              <span className="px-1.5 py-0.5 rounded bg-[#FACC15] text-[#07142B] text-[9px] font-extrabold uppercase">
                                Cover
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  setPropImages((prev) => {
                                    const picked = prev[idx];
                                    return [picked, ...prev.filter((_, i) => i !== idx)];
                                  });
                                }}
                                className="px-1.5 py-0.5 rounded bg-black/70 text-white text-[9px] font-bold hover:bg-[#FACC15] hover:text-[#07142B] cursor-pointer"
                              >
                                Make Cover
                              </button>
                            )}
                            {orient && (
                              <span className="px-1.5 py-0.5 rounded bg-[#07142B]/90 text-white text-[9px] font-mono-tech">
                                {orient.category}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Description</label>
                <textarea
                  rows={3}
                  value={propDesc}
                  onChange={(e) => setPropDesc(e.target.value)}
                  placeholder="Highlight title documents, infrastructure, and investment potential..."
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={isPushingLive || isUploadingImage}
                className="w-full py-3.5 rounded-xl bg-[#0A1D42] hover:bg-[#07142B] text-[#FACC15] font-bold text-xs uppercase tracking-wider cursor-pointer flex items-center justify-center gap-2 shadow-md disabled:opacity-60"
              >
                <Save className="w-4 h-4" />
                <span>
                  {editingPropertyId
                    ? 'Save & Push Property Changes Live'
                    : 'Publish & Push Property Live'}
                </span>
              </button>
            </form>

            {/* Existing Properties List with Edit & Delete */}
            <div className="lg:col-span-7 space-y-3">
              {properties.map((p) => (
                <div
                  key={p.id}
                  className="bg-white rounded-2xl p-4 border border-slate-200 flex items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-20 h-16 rounded-xl overflow-hidden bg-slate-100 shrink-0 border border-slate-200">
                      <SafeImage
                        src={p.images[0]}
                        alt={p.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono-tech text-[10px] font-bold px-2 py-0.5 rounded bg-[#FACC15] text-[#07142B]">
                          {p.id}
                        </span>
                        <span className="text-xs font-semibold text-[#0A1D42]">{p.type}</span>
                        <span className="text-xs font-bold text-slate-500">• {p.area}</span>
                      </div>
                      <h4 className="font-bold text-sm text-[#07142B] truncate mt-1">
                        {p.title}
                      </h4>
                      <p className="text-xs text-slate-500 font-mono-tech">{p.priceFormatted}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      onClick={() => startEditProperty(p)}
                      className="px-3 py-2 rounded-xl text-xs font-bold text-[#0A1D42] bg-blue-50 hover:bg-blue-100 flex items-center gap-1 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Edit / Photo</span>
                    </button>
                    <button
                      onClick={() => deleteProperty(p.id)}
                      className="p-2 rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                      aria-label="Delete property"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* =====================================================================
            TAB 2: CO-OWNERSHIP SYNDICATES MANAGER
        ====================================================================== */}
        {activeTab === 'coownership' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <form
              onSubmit={handleSaveCoOwnership}
              className="lg:col-span-5 bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4 h-fit"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-serif-luxury text-xl font-bold text-[#07142B]">
                  {editingCoId ? `Edit Pool (${editingCoId})` : 'Add Co-Ownership Pool'}
                </h3>
                {editingCoId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingCoId(null);
                      setCoTitle('');
                    }}
                    className="text-xs font-bold text-slate-500 hover:text-red-600"
                  >
                    Cancel
                  </button>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Pool Title *</label>
                <input
                  type="text"
                  required
                  value={coTitle}
                  onChange={(e) => setCoTitle(e.target.value)}
                  placeholder="e.g. Akowonjo–Egbeda Executive Rental Pool"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Location *</label>
                <input
                  type="text"
                  required
                  value={coLocation}
                  onChange={(e) => setCoLocation(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Price Per Slot *
                  </label>
                  <input
                    type="text"
                    required
                    value={coPricePerSlot}
                    onChange={(e) => setCoPricePerSlot(e.target.value)}
                    placeholder="₦9,000,000"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Total Asset Value *
                  </label>
                  <input
                    type="text"
                    required
                    value={coTotalValue}
                    onChange={(e) => setCoTotalValue(e.target.value)}
                    placeholder="₦180,000,000"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Total Slots
                  </label>
                  <input
                    type="number"
                    value={coTotalSlots}
                    onChange={(e) => setCoTotalSlots(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Available Slots
                  </label>
                  <input
                    type="number"
                    value={coAvailableSlots}
                    onChange={(e) => setCoAvailableSlots(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Projected Yield
                  </label>
                  <input
                    type="text"
                    value={coProjectedYield}
                    onChange={(e) => setCoProjectedYield(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Minimum Hold
                  </label>
                  <input
                    type="text"
                    value={coMinimumHold}
                    onChange={(e) => setCoMinimumHold(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-700">
                  Pool Image (Choose from Computer or Paste Link)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={coImage}
                    onChange={(e) => setCoImage(e.target.value)}
                    className="flex-1 px-3.5 py-2 rounded-xl border border-slate-200 text-xs"
                  />
                  <label className="px-3.5 py-2 rounded-xl bg-[#0A1D42] text-[#FACC15] text-xs font-bold cursor-pointer flex items-center gap-1.5 shrink-0">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload File</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) =>
                        handleSingleFileUpload(e, async (url) => {
                          setCoImage(url);
                          if (editingCoId) {
                            const existing = coOwnershipAssets.find((c) => c.id === editingCoId);
                            if (existing) {
                              await updateCoOwnershipAsset({ ...existing, image: url });
                              showToast(`Uploaded & pushed photo live to ${editingCoId}!`);
                              return;
                            }
                          }
                          showToast('Photo uploaded! Click Publish below to push live.');
                        })
                      }
                    />
                  </label>
                </div>
                {coImage && (
                  <div className="aspect-[16/9] rounded-xl overflow-hidden border border-slate-200 bg-[#07142B]">
                    <SafeImage
                      src={coImage}
                      alt="Co-ownership preview"
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={isPushingLive}
                className="w-full py-3.5 rounded-xl bg-[#0A1D42] hover:bg-[#07142B] text-[#FACC15] font-bold text-xs uppercase tracking-wider cursor-pointer"
              >
                {editingCoId
                  ? 'Save & Push Co-Ownership Changes Live'
                  : 'Publish & Push Co-Ownership Pool Live'}
              </button>
            </form>

            <div className="lg:col-span-7 space-y-3">
              {coOwnershipAssets.map((c) => (
                <div
                  key={c.id}
                  className="bg-white rounded-2xl p-4 border border-slate-200 flex items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-20 h-16 rounded-xl overflow-hidden bg-slate-100 shrink-0">
                      <SafeImage
                        src={c.image}
                        alt={c.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="min-w-0">
                      <span className="font-mono-tech text-[10px] font-bold px-2 py-0.5 rounded bg-[#FACC15] text-[#07142B]">
                        {c.id} • {c.availableSlots}/{c.totalSlots} Slots
                      </span>
                      <h4 className="font-bold text-sm text-[#07142B] truncate mt-1">{c.title}</h4>
                      <p className="text-xs text-slate-500">
                        {c.pricePerSlot} per slot • {c.projectedYield}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => startEditCo(c)}
                      className="px-3 py-2 rounded-xl text-xs font-bold text-[#0A1D42] bg-blue-50 hover:bg-blue-100 flex items-center gap-1 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>
                    <button
                      onClick={() => deleteCoOwnershipAsset(c.id)}
                      className="p-2 rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* =====================================================================
            TAB 3: DEVELOPMENTS MANAGER
        ====================================================================== */}
        {activeTab === 'developments' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <form
              onSubmit={handleSaveDevelopment}
              className="lg:col-span-5 bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4 h-fit"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-serif-luxury text-xl font-bold text-[#07142B]">
                  {editingDevId ? `Edit Development (${editingDevId})` : 'Add Estate Development'}
                </h3>
                {editingDevId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingDevId(null);
                      setDevName('');
                    }}
                    className="text-xs font-bold text-slate-500 hover:text-red-600"
                  >
                    Cancel
                  </button>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Estate Name *</label>
                <input
                  type="text"
                  required
                  value={devName}
                  onChange={(e) => setDevName(e.target.value)}
                  placeholder="e.g. Etosmania Gold Crest Courts"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Tagline *</label>
                <input
                  type="text"
                  required
                  value={devTagline}
                  onChange={(e) => setDevTagline(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Location *</label>
                  <input
                    type="text"
                    required
                    value={devLocation}
                    onChange={(e) => setDevLocation(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Starting Price *
                  </label>
                  <input
                    type="text"
                    required
                    value={devStartingPrice}
                    onChange={(e) => setDevStartingPrice(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Status</label>
                  <select
                    value={devStatus}
                    onChange={(e) =>
                      setDevStatus(e.target.value as 'Ongoing' | 'Completed' | 'Upcoming')
                    }
                    className="w-full px-2.5 py-2 rounded-xl border border-slate-200 text-xs bg-white"
                  >
                    <option value="Ongoing">Ongoing</option>
                    <option value="Completed">Completed</option>
                    <option value="Upcoming">Upcoming</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Total Units</label>
                  <input
                    type="number"
                    value={devTotalUnits}
                    onChange={(e) => setDevTotalUnits(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Units Left</label>
                  <input
                    type="number"
                    value={devAvailableUnits}
                    onChange={(e) => setDevAvailableUnits(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-700">
                  Estate Image (Choose from Computer or Paste Link)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={devHeroImage}
                    onChange={(e) => setDevHeroImage(e.target.value)}
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-xs"
                  />
                  <label className="px-3.5 py-2 rounded-xl bg-[#0A1D42] text-[#FACC15] text-xs font-bold cursor-pointer flex items-center gap-1.5 shrink-0">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload File</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) =>
                        handleSingleFileUpload(e, async (url) => {
                          setDevHeroImage(url);
                          if (editingDevId) {
                            const existing = developments.find((d) => d.id === editingDevId);
                            if (existing) {
                              await updateDevelopment({
                                ...existing,
                                heroImage: url,
                                gallery: [url, ...(existing.gallery?.slice(1) || [])],
                              });
                              showToast(`Uploaded & pushed photo live to ${editingDevId}!`);
                              return;
                            }
                          }
                          showToast('Photo uploaded! Click Publish below to push live.');
                        })
                      }
                    />
                  </label>
                </div>
                {devHeroImage && (
                  <div className="aspect-[16/9] rounded-xl overflow-hidden border border-slate-200 bg-[#07142B]">
                    <SafeImage
                      src={devHeroImage}
                      alt="Development preview"
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Description</label>
                <textarea
                  rows={3}
                  value={devDesc}
                  onChange={(e) => setDevDesc(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={isPushingLive}
                className="w-full py-3.5 rounded-xl bg-[#0A1D42] hover:bg-[#07142B] text-[#FACC15] font-bold text-xs uppercase tracking-wider cursor-pointer"
              >
                {editingDevId
                  ? 'Save & Push Development Changes Live'
                  : 'Publish & Push Development Live'}
              </button>
            </form>

            <div className="lg:col-span-7 space-y-3">
              {developments.map((d) => (
                <div
                  key={d.id}
                  className="bg-white rounded-2xl p-4 border border-slate-200 flex items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-20 h-16 rounded-xl overflow-hidden bg-slate-100 shrink-0">
                      <SafeImage
                        src={d.heroImage}
                        alt={d.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="min-w-0">
                      <span className="font-mono-tech text-[10px] font-bold px-2 py-0.5 rounded bg-[#FACC15] text-[#07142B]">
                        {d.id} • {d.status}
                      </span>
                      <h4 className="font-bold text-sm text-[#07142B] truncate mt-1">{d.name}</h4>
                      <p className="text-xs text-slate-500">{d.startingPrice}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => startEditDev(d)}
                      className="px-3 py-2 rounded-xl text-xs font-bold text-[#0A1D42] bg-blue-50 hover:bg-blue-100 flex items-center gap-1 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>
                    <button
                      onClick={() => deleteDevelopment(d.id)}
                      className="p-2 rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* =====================================================================
            TAB 4: SERVICES PILLARS MANAGER
        ====================================================================== */}
        {activeTab === 'services' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <form
              onSubmit={handleSaveService}
              className="lg:col-span-5 bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4 h-fit"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-serif-luxury text-xl font-bold text-[#07142B]">
                  {editingServiceId ? 'Edit Service Pillar' : 'Add Service Pillar'}
                </h3>
                {editingServiceId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingServiceId(null);
                      setSrvTitle('');
                    }}
                    className="text-xs font-bold text-slate-500 hover:text-red-600"
                  >
                    Cancel
                  </button>
                )}
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Number</label>
                  <input
                    type="text"
                    value={srvNumber}
                    onChange={(e) => setSrvNumber(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Service Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={srvTitle}
                    onChange={(e) => setSrvTitle(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Short Summary *
                </label>
                <input
                  type="text"
                  required
                  value={srvShortDesc}
                  onChange={(e) => setSrvShortDesc(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Full Description *
                </label>
                <textarea
                  rows={4}
                  required
                  value={srvDescription}
                  onChange={(e) => setSrvDescription(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  CTA Button Label
                </label>
                <input
                  type="text"
                  value={srvCtaText}
                  onChange={(e) => setSrvCtaText(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={isPushingLive}
                className="w-full py-3.5 rounded-xl bg-[#0A1D42] hover:bg-[#07142B] text-[#FACC15] font-bold text-xs uppercase tracking-wider cursor-pointer"
              >
                {editingServiceId
                  ? 'Save & Push Service Pillar Live'
                  : 'Add & Push Service Pillar Live'}
              </button>
            </form>

            <div className="lg:col-span-7 space-y-3">
              {services.map((s) => (
                <div
                  key={s.id}
                  className="bg-white rounded-2xl p-4 border border-slate-200 flex items-center justify-between gap-4"
                >
                  <div>
                    <span className="font-mono-tech text-[10px] font-bold px-2 py-0.5 rounded bg-[#FACC15] text-[#07142B]">
                      Pillar {s.number}
                    </span>
                    <h4 className="font-bold text-sm text-[#07142B] mt-1">{s.title}</h4>
                    <p className="text-xs text-slate-500 line-clamp-1">{s.shortDesc}</p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      onClick={() => startEditService(s)}
                      className="px-3 py-2 rounded-xl text-xs font-bold text-[#0A1D42] bg-blue-50 hover:bg-blue-100 flex items-center gap-1 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>
                    <button
                      onClick={() => deleteService(s.id)}
                      className="p-2 rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* =====================================================================
            TAB 5: GLOBAL WEBSITE & HERO STYLE CMS (ADMIN-ONLY HERO SWITCHER)
        ====================================================================== */}
        {activeTab === 'cms' && (
          <form
            onSubmit={handleSaveSiteConfig}
            className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6 max-w-3xl"
          >
            <div>
              <h3 className="font-serif-luxury text-2xl font-bold text-[#07142B]">
                Hero Layout &amp; Global Website Content Editor
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Control the landing page Hero Style (Full-Image Hero is the default for deployment;
                the switcher has been removed from the public frontend and kept strictly here in
                the Admin Panel).
              </p>
            </div>

            {/* Hero Layout Mode Selector (Admin-Only) */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">
                Landing Page Hero Style (Admin Control Only)
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={async () => {
                    const next = { ...cmsConfig, heroStyle: 'full-bleed' as const };
                    setCmsConfig(next);
                    await updateSiteConfig(next);
                    showToast('Switched to Full-Image Hero & pushed live!');
                  }}
                  className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                    cmsConfig.heroStyle === 'full-bleed'
                      ? 'bg-[#0A1D42] text-white border-[#0A1D42] shadow-md'
                      : 'bg-slate-50 text-[#07142B] border-slate-200'
                  }`}
                >
                  <p className="font-bold text-sm">
                    Full-Image Hero (Default for Deployment)
                  </p>
                  <p
                    className={`text-xs mt-1 ${
                      cmsConfig.heroStyle === 'full-bleed'
                        ? 'text-blue-100/80'
                        : 'text-slate-500'
                    }`}
                  >
                    Immersive full-screen luxury residence backdrop with typography overlaid.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={async () => {
                    const next = { ...cmsConfig, heroStyle: 'split' as const };
                    setCmsConfig(next);
                    await updateSiteConfig(next);
                    showToast('Switched to Split Hero & pushed live!');
                  }}
                  className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                    cmsConfig.heroStyle === 'split'
                      ? 'bg-[#0A1D42] text-white border-[#0A1D42] shadow-md'
                      : 'bg-slate-50 text-[#07142B] border-slate-200'
                  }`}
                >
                  <p className="font-bold text-sm">Picture-in-Picture Split Hero</p>
                  <p
                    className={`text-xs mt-1 ${
                      cmsConfig.heroStyle === 'split' ? 'text-blue-100/80' : 'text-slate-500'
                    }`}
                  >
                    Left editorial headline with dual framed architectural showcase cards on right.
                  </p>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Hero Top Badge
                </label>
                <input
                  type="text"
                  value={cmsConfig.heroBadge}
                  onChange={(e) => setCmsConfig({ ...cmsConfig, heroBadge: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Hero Headline Line 1
                </label>
                <input
                  type="text"
                  value={cmsConfig.heroTitleLine1}
                  onChange={(e) => setCmsConfig({ ...cmsConfig, heroTitleLine1: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Hero Gold Highlight Line
              </label>
              <input
                type="text"
                value={cmsConfig.heroTitleHighlight}
                onChange={(e) =>
                  setCmsConfig({ ...cmsConfig, heroTitleHighlight: e.target.value })
                }
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Hero Subtitle</label>
              <textarea
                rows={2}
                value={cmsConfig.heroSubtitle}
                onChange={(e) => setCmsConfig({ ...cmsConfig, heroSubtitle: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-700">
                Hero Primary Image (Choose from Computer or Paste Link)
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={cmsConfig.heroImage}
                  onChange={(e) => setCmsConfig({ ...cmsConfig, heroImage: e.target.value })}
                  className="flex-1 px-3.5 py-2 rounded-xl border border-slate-200 text-xs"
                />
                <label className="px-3.5 py-2 rounded-xl bg-[#0A1D42] text-[#FACC15] text-xs font-bold cursor-pointer flex items-center gap-1.5 shrink-0">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Choose from Computer</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) =>
                      handleSingleFileUpload(e, async (url) => {
                        const next = { ...cmsConfig, heroImage: url };
                        setCmsConfig(next);
                        await updateSiteConfig(next);
                        showToast('Hero image uploaded & pushed live to website!');
                      })
                    }
                  />
                </label>
              </div>
              {cmsConfig.heroImage && (
                <div className="aspect-[16/9] rounded-2xl overflow-hidden border border-slate-200 bg-[#07142B]">
                  <SafeImage
                    src={cmsConfig.heroImage}
                    alt="Hero background preview"
                    fitMode="cover"
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Mission Statement
                </label>
                <textarea
                  rows={3}
                  value={cmsConfig.missionStatement}
                  onChange={(e) =>
                    setCmsConfig({ ...cmsConfig, missionStatement: e.target.value })
                  }
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Vision Statement
                </label>
                <textarea
                  rows={3}
                  value={cmsConfig.visionStatement}
                  onChange={(e) => setCmsConfig({ ...cmsConfig, visionStatement: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Head Office Address
                </label>
                <input
                  type="text"
                  value={cmsConfig.headOfficeAddress}
                  onChange={(e) =>
                    setCmsConfig({ ...cmsConfig, headOfficeAddress: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Official Email
                </label>
                <input
                  type="email"
                  value={cmsConfig.contactEmail}
                  onChange={(e) => setCmsConfig({ ...cmsConfig, contactEmail: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isPushingLive}
              className="py-3.5 px-6 rounded-xl bg-[#0A1D42] hover:bg-[#07142B] text-[#FACC15] font-bold text-xs uppercase tracking-wider cursor-pointer flex items-center gap-2 shadow-md"
            >
              <Save className="w-4 h-4" />
              <span>Save &amp; Push Global Website Settings Live</span>
            </button>
          </form>
        )}

        {/* =====================================================================
            TAB 6: BOOKINGS & INQUIRIES
        ====================================================================== */}
        {activeTab === 'leads' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="space-y-4">
              <h3 className="font-serif-luxury text-xl font-bold text-[#07142B]">
                Inspection Bookings ({bookings.length})
              </h3>
              {bookings.length === 0 ? (
                <div className="bg-white rounded-2xl p-8 text-center text-sm text-slate-500 border border-slate-200">
                  No inspection bookings logged yet.
                </div>
              ) : (
                bookings.map((b) => (
                  <div
                    key={b.id}
                    className="bg-white rounded-2xl p-5 border border-slate-200 space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono-tech text-xs font-bold text-[#0A1D42]">
                        {b.id} • {b.inspectionType}
                      </span>
                      <span className="px-2.5 py-0.5 rounded text-xs font-bold bg-emerald-50 text-emerald-700">
                        {b.status}
                      </span>
                    </div>
                    <h4 className="font-bold text-base text-[#07142B]">{b.clientName}</h4>
                    <p className="text-xs text-slate-600">
                      Property: <strong>{b.propertyTitle}</strong>
                    </p>
                    <p className="text-xs text-slate-500">
                      Date: {b.preferredDate} at {b.preferredTime} • Tel: {b.clientPhone}
                    </p>
                    <div className="pt-2 flex gap-2">
                      <button
                        onClick={() => updateBookingStatus(b.id, 'Confirmed')}
                        className="px-3 py-1.5 rounded-lg bg-[#0A1D42] text-[#FACC15] text-xs font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Mark Confirmed</span>
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="space-y-4">
              <h3 className="font-serif-luxury text-xl font-bold text-[#07142B]">
                Direct Advisory Inquiries ({inquiries.length})
              </h3>
              {inquiries.length === 0 ? (
                <div className="bg-white rounded-2xl p-8 text-center text-sm text-slate-500 border border-slate-200">
                  No contact inquiries submitted yet.
                </div>
              ) : (
                inquiries.map((inq) => (
                  <div
                    key={inq.id}
                    className="bg-white rounded-2xl p-5 border border-slate-200 space-y-2"
                  >
                    <span className="font-mono-tech text-xs font-bold text-[#0A1D42]">
                      {inq.id} • {inq.serviceCategory} ({inq.budgetRange})
                    </span>
                    <h4 className="font-bold text-base text-[#07142B]">{inq.fullName}</h4>
                    <p className="text-xs text-slate-500">
                      {inq.email} • {inq.phone}
                    </p>
                    <p className="text-xs text-slate-700 bg-slate-50 p-3 rounded-xl">
                      {inq.message}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
