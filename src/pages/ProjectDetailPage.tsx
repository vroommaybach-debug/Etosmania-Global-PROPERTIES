import React, { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  MapPin,
  Calendar,
  CheckCircle2,
  MessageCircle,
  ArrowLeft,
  ShieldCheck,
  Building2,
  Expand,
  Route,
  Camera,
  Lock,
  Zap,
  Lamp,
  Droplets,
  FileCheck2,
  CreditCard,
} from 'lucide-react';
import { useData } from '../context/DataContext';
import { SafeImage } from '../components/common/SafeImage';
import { LightboxModal } from '../components/gallery/LightboxModal';
import { SEOHead } from '../components/common/SEOHead';
import { buildDevelopmentDetailSEO } from '../utils/seoMetadata';
import { getWhatsAppUrl } from '../utils/whatsapp';

function getInfraIcon(label: string) {
  const lower = label.toLowerCase();
  if (lower.includes('road')) return Route;
  if (lower.includes('cctv') || lower.includes('camera')) return Camera;
  if (lower.includes('gate') || lower.includes('security')) return Lock;
  if (lower.includes('power') || lower.includes('electric')) return Zap;
  if (lower.includes('light')) return Lamp;
  if (lower.includes('drain') || lower.includes('water')) return Droplets;
  return CheckCircle2;
}

export const ProjectDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { developments, openInspectionModal } = useData();
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [photoIndex, setPhotoIndex] = useState(0);
  const [selectedTierIdx, setSelectedTierIdx] = useState<number>(-1); // -1 = All tiers

  const project = developments.find((d) => d.id === id);

  if (!project) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center p-6 text-center">
        <h2 className="font-serif-luxury text-3xl font-bold text-[#07142B] mb-2">
          Estate Development Not Found
        </h2>
        <Link
          to="/developments"
          className="mt-4 px-6 py-3 rounded-xl bg-[#0A1D42] text-white font-bold text-xs uppercase tracking-wider"
        >
          Back to Developments
        </Link>
      </div>
    );
  }

  const galleryImages =
    project.gallery && project.gallery.length > 0
      ? project.gallery
      : project.heroImage
      ? [project.heroImage]
      : [];

  const seoConfig = buildDevelopmentDetailSEO(project);
  const tiers = project.plotTiers || [];
  const hasPlans = tiers.some((t) => t.plans && t.plans.length > 0);
  const visibleTiers =
    selectedTierIdx >= 0 && tiers[selectedTierIdx] ? [tiers[selectedTierIdx]] : tiers;

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-24">
      <SEOHead config={seoConfig} />

      {/* Top Navigation Bar */}
      <div className="bg-[#07142B] text-white py-5 border-b-2 border-[#FACC15]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/developments"
            className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#FACC15] hover:underline"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to All Developments</span>
          </Link>
          <div className="flex items-center gap-2 text-xs text-blue-200 font-mono-tech">
            {project.isHeroFeatured && (
              <span className="px-2.5 py-0.5 rounded bg-[#FACC15] text-[#07142B] font-extrabold uppercase tracking-wider text-[10px]">
                Flagship Estate
              </span>
            )}
            <span>{project.status} Development</span>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-10">
        {/* Hero Header & Multi-Image Gallery Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          <div
            onClick={() => {
              setPhotoIndex(0);
              setLightboxOpen(true);
            }}
            className="lg:col-span-7 relative min-h-[340px] sm:min-h-[440px] rounded-3xl overflow-hidden bg-[#07142B] shadow-xl cursor-pointer group border border-slate-200"
          >
            <SafeImage
              src={galleryImages[0] || project.heroImage}
              alt={project.name}
              fitMode="auto"
              className="w-full h-full object-cover"
            />
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setPhotoIndex(0);
                setLightboxOpen(true);
              }}
              className="absolute bottom-4 right-4 z-20 px-4 py-2 rounded-xl bg-[#07142B]/90 text-[#FACC15] text-xs font-bold flex items-center gap-1.5 backdrop-blur-xs border border-[#FACC15]/40 cursor-pointer hover:bg-[#0A1D42]"
            >
              <Expand className="w-3.5 h-3.5" />
              <span>View Full Gallery ({galleryImages.length})</span>
            </button>
          </div>

          <div className="lg:col-span-5 grid grid-cols-2 lg:grid-cols-1 gap-4">
            {galleryImages.slice(1, 3).map((img, i) => (
              <button
                type="button"
                key={`${img}-${i}`}
                onClick={() => {
                  setPhotoIndex(i + 1);
                  setLightboxOpen(true);
                }}
                className="relative min-h-[160px] lg:min-h-[210px] rounded-2xl overflow-hidden bg-[#07142B] border border-slate-200 shadow-md cursor-pointer group text-left"
              >
                <SafeImage
                  src={img}
                  alt={`${project.name} banner ${i + 2}`}
                  fitMode="auto"
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <span className="absolute bottom-2.5 right-2.5 z-20 px-2.5 py-1 rounded-lg bg-[#07142B]/85 text-white text-[10px] font-mono-tech border border-white/15">
                  Expand {i + 2}/{galleryImages.length}
                </span>
              </button>
            ))}
            {galleryImages.length === 1 && (
              <div className="col-span-2 lg:col-span-1 rounded-2xl bg-[#07142B] text-white p-6 flex flex-col justify-center border border-[#FACC15]/30 space-y-2">
                <p className="text-xs font-mono-tech uppercase tracking-widest text-[#FACC15]">
                  Official Estate Brochure
                </p>
                <h2 className="font-serif-luxury text-2xl font-bold">{project.name}</h2>
                <p className="text-sm text-blue-100/85">{project.tagline}</p>
              </div>
            )}
          </div>
        </div>

        {/* Main Content + Sticky Action Sidebar */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8 space-y-8">
            {/* Title, Approvals & Overview Card */}
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-3 py-1 rounded-md bg-[#0A1D42] text-[#FACC15] font-mono-tech text-xs font-bold uppercase tracking-wider">
                  {project.status}
                </span>
                {project.allocationStatus && (
                  <span className="px-3 py-1 rounded-md bg-[#FACC15] text-[#07142B] text-xs font-extrabold uppercase tracking-wider">
                    {project.allocationStatus}
                  </span>
                )}
                {project.titleDocument && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold">
                    <FileCheck2 className="w-3.5 h-3.5" />
                    <span>{project.titleDocument}</span>
                  </span>
                )}
              </div>

              <div>
                <h1 className="font-serif-luxury text-3xl sm:text-5xl font-bold text-[#07142B] leading-tight">
                  {project.name}
                </h1>
                <p className="text-base sm:text-lg text-[#0A1D42] font-semibold mt-2">
                  {project.tagline}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate-700 pt-2 border-t border-slate-100">
                <div className="flex items-start gap-2.5 p-3 rounded-xl bg-[#F8FAFC] border border-slate-200/80">
                  <MapPin className="w-4 h-4 text-[#EAB308] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">
                      Location
                    </p>
                    <p className="font-semibold text-[#07142B] mt-0.5">{project.location}</p>
                  </div>
                </div>

                {project.developerPartner && (
                  <div className="flex items-start gap-2.5 p-3 rounded-xl bg-[#F8FAFC] border border-slate-200/80">
                    <Building2 className="w-4 h-4 text-[#0A1D42] shrink-0 mt-0.5" />
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">
                        Developer Partner
                      </p>
                      <p className="font-semibold text-[#07142B] mt-0.5">
                        {project.developerPartner}
                      </p>
                    </div>
                  </div>
                )}

                {project.governmentApproval && (
                  <div className="flex items-start gap-2.5 p-3 rounded-xl bg-[#F8FAFC] border border-slate-200/80">
                    <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">
                        Government Approval
                      </p>
                      <p className="font-semibold text-[#07142B] mt-0.5">
                        {project.governmentApproval}
                      </p>
                    </div>
                  </div>
                )}

                <div className="flex items-start gap-2.5 p-3 rounded-xl bg-[#F8FAFC] border border-slate-200/80">
                  <Calendar className="w-4 h-4 text-[#0A1D42] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">
                      Availability &amp; Delivery
                    </p>
                    <p className="font-semibold text-[#07142B] mt-0.5 tabular-nums">
                      {project.completionDate} • {project.availableUnits} of {project.totalUnits}{' '}
                      Units Open
                    </p>
                  </div>
                </div>
              </div>

              <div>
                <h2 className="font-serif-luxury text-2xl font-bold text-[#07142B] mb-2">
                  Masterplan &amp; Investment Overview
                </h2>
                <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                  {project.description}
                </p>
              </div>
            </div>

            {/* Plot Tiers Section */}
            {tiers.length > 0 && (
              <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-5">
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-mono-tech uppercase tracking-widest text-[#EAB308] font-bold">
                      Residential &amp; Commercial Allocations
                    </p>
                    <h2 className="font-serif-luxury text-2xl sm:text-3xl font-bold text-[#07142B] mt-1">
                      Prime Plot Tiers &amp; Pricing
                    </h2>
                  </div>
                  {project.installmentDuration && (
                    <span className="px-3 py-1 rounded-md bg-[#0A1D42] text-[#FACC15] text-xs font-mono-tech font-bold">
                      {project.installmentDuration} Options
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {tiers.map((tier, idx) => (
                    <div
                      key={`${tier.label}-${idx}`}
                      className="rounded-2xl p-5 bg-[#07142B] text-white border border-[#FACC15]/40 flex flex-col justify-between space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-mono-tech uppercase tracking-widest text-[#FACC15] font-bold">
                          {tier.category} • {tier.label}
                        </span>
                        <span className="text-[11px] font-mono-tech text-blue-200">
                          {tier.sqm.toLocaleString()} SQM
                        </span>
                      </div>
                      <div>
                        <p className="font-mono-tech text-2xl sm:text-3xl font-bold text-white tabular-nums">
                          {tier.price}
                        </p>
                        <p className="text-xs text-blue-100/80 mt-1">{tier.zone}</p>
                      </div>
                      <div className="pt-3 border-t border-white/15 flex items-center justify-between text-xs">
                        <span className="text-blue-200/80">Initial Deposit</span>
                        <span className="font-mono-tech font-bold text-[#FACC15] tabular-nums">
                          {tier.initialDeposit}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Installment Payment Plan Table */}
            {hasPlans && (
              <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-mono-tech uppercase tracking-widest text-[#0A1D42] font-bold flex items-center gap-1.5">
                      <CreditCard className="w-3.5 h-3.5 text-[#EAB308]" />
                      <span>Flexible Payment Structure</span>
                    </p>
                    <h2 className="font-serif-luxury text-2xl sm:text-3xl font-bold text-[#07142B] mt-1">
                      Installment Payment Plan
                    </h2>
                  </div>

                  {/* Filter pills for plot sizes */}
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => setSelectedTierIdx(-1)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                        selectedTierIdx === -1
                          ? 'bg-[#0A1D42] text-[#FACC15]'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      All Tiers
                    </button>
                    {tiers.map((tier, idx) => (
                      <button
                        type="button"
                        key={tier.label}
                        onClick={() => setSelectedTierIdx(idx)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                          selectedTierIdx === idx
                            ? 'bg-[#0A1D42] text-[#FACC15]'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        {tier.label}
                      </button>
                    ))}
                  </div>
                </div>

                {project.paymentPlanSummary && (
                  <div className="px-4 py-2.5 rounded-xl bg-[#07142B] text-[#FACC15] text-xs font-mono-tech font-bold text-center tracking-wide">
                    {project.paymentPlanSummary}
                  </div>
                )}

                <div className="overflow-x-auto rounded-2xl border border-slate-200">
                  <table className="w-full text-left border-collapse min-w-[640px]">
                    <thead>
                      <tr className="bg-[#0A1D42] text-white text-[11px] font-mono-tech uppercase tracking-wider">
                        <th className="py-3.5 px-4 font-bold">Plot Size</th>
                        <th className="py-3.5 px-4 font-bold">Duration</th>
                        <th className="py-3.5 px-4 font-bold text-right">Total Amount (₦)</th>
                        <th className="py-3.5 px-4 font-bold text-right">Initial Deposit (₦)</th>
                        <th className="py-3.5 px-4 font-bold text-right">Monthly Repayment (₦)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 text-sm">
                      {visibleTiers.map((tier) =>
                        (tier.plans || []).map((plan, pIdx) => (
                          <tr
                            key={`${tier.label}-${plan.duration}-${pIdx}`}
                            className={pIdx % 2 === 0 ? 'bg-white' : 'bg-[#F8FAFC]'}
                          >
                            {pIdx === 0 && (
                              <td
                                rowSpan={tier.plans?.length || 1}
                                className="py-3.5 px-4 font-bold text-[#07142B] bg-amber-50/70 border-r border-slate-200 align-middle"
                              >
                                <span className="block">{tier.label}</span>
                                <span className="text-[11px] font-semibold text-slate-500">
                                  {tier.category}
                                </span>
                              </td>
                            )}
                            <td className="py-3 px-4 font-mono-tech text-xs font-bold text-[#0A1D42] whitespace-nowrap">
                              {plan.duration}{' '}
                              <span className="text-slate-500 font-semibold">
                                ({plan.surcharge})
                              </span>
                            </td>
                            <td className="py-3 px-4 font-mono-tech font-bold text-[#07142B] text-right tabular-nums whitespace-nowrap">
                              {plan.totalAmount}
                            </td>
                            <td className="py-3 px-4 font-mono-tech font-semibold text-slate-700 text-right tabular-nums whitespace-nowrap">
                              {plan.initialDeposit}
                            </td>
                            <td className="py-3 px-4 font-mono-tech font-bold text-emerald-700 text-right tabular-nums whitespace-nowrap">
                              {plan.monthlyRepayment}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                <p className="text-[11px] text-slate-500">
                  Secure Your Plot Today • Flexible Payment Structure • Subject to Terms &amp;
                  Conditions.
                </p>
              </div>
            )}

            {/* Infrastructure & Amenities */}
            {project.infrastructure && project.infrastructure.length > 0 && (
              <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-5">
                <h3 className="font-serif-luxury text-2xl font-bold text-[#07142B]">
                  Estate Infrastructure
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {project.infrastructure.map((infra, idx) => {
                    const Icon = getInfraIcon(infra);
                    return (
                      <div
                        key={`${infra}-${idx}`}
                        className="flex items-center gap-3 p-4 rounded-2xl bg-[#F8FAFC] border border-slate-200"
                      >
                        <div className="w-10 h-10 rounded-xl bg-[#0A1D42] text-[#FACC15] flex items-center justify-center shrink-0">
                          <Icon className="w-5 h-5" />
                        </div>
                        <span className="text-xs sm:text-sm font-bold text-[#07142B]">{infra}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Key Highlights */}
            {project.highlights.length > 0 && (
              <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-5">
                <h3 className="font-serif-luxury text-2xl font-bold text-[#07142B]">
                  Key Estate Highlights
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {project.highlights.map((hl, idx) => (
                    <div
                      key={idx}
                      className="flex items-start gap-2.5 p-3.5 rounded-xl bg-[#F8FAFC] border border-slate-200/80 text-xs sm:text-sm font-semibold text-slate-700"
                    >
                      <CheckCircle2 className="w-4 h-4 text-[#0A1D42] shrink-0 mt-0.5" />
                      <span>{hl}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Full Gallery Grid (if more than 3 photos or browsing all banners together) */}
            {galleryImages.length > 0 && (
              <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-5">
                <h3 className="font-serif-luxury text-2xl font-bold text-[#07142B]">
                  Project Gallery &amp; Official Banners ({galleryImages.length})
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {galleryImages.map((img, i) => (
                    <button
                      type="button"
                      key={`${img}-${i}`}
                      onClick={() => {
                        setPhotoIndex(i);
                        setLightboxOpen(true);
                      }}
                      className="aspect-[4/5] rounded-2xl overflow-hidden bg-[#07142B] border border-slate-200 cursor-pointer group relative"
                    >
                      <SafeImage
                        src={img}
                        alt={`${project.name} gallery ${i + 1}`}
                        fitMode="auto"
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Sticky Inquiry Sidebar */}
          <div className="lg:col-span-4">
            <div className="bg-white rounded-3xl p-6 sm:p-7 border-2 border-[#0A1D42]/20 shadow-xl sticky top-28 space-y-6">
              <div>
                <p className="text-xs font-mono-tech uppercase tracking-widest text-slate-400">
                  Allocation Price Range
                </p>
                <p className="font-mono-tech text-2xl font-bold text-[#0A1D42] mt-1 tabular-nums">
                  {project.startingPrice}
                </p>
                {project.initialDepositRange && (
                  <p className="text-xs font-semibold text-emerald-700 mt-1.5 tabular-nums">
                    Initial Deposit: {project.initialDepositRange}
                  </p>
                )}
                {project.installmentDuration && (
                  <p className="text-xs text-slate-600 mt-0.5">
                    Flexible Installments: <strong>{project.installmentDuration}</strong>
                  </p>
                )}
              </div>

              <div className="space-y-2.5 text-xs bg-[#F8FAFC] p-4 rounded-2xl border border-slate-200/80">
                {project.titleDocument && (
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">Title:</span>
                    <span className="font-bold text-[#07142B] text-right">
                      {project.titleDocument}
                    </span>
                  </div>
                )}
                {project.allocationStatus && (
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">Allocation:</span>
                    <span className="font-bold text-emerald-700 text-right">
                      {project.allocationStatus}
                    </span>
                  </div>
                )}
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Open Units:</span>
                  <span className="font-mono-tech font-bold text-[#07142B] tabular-nums">
                    {project.availableUnits} / {project.totalUnits}
                  </span>
                </div>
              </div>

              <div className="space-y-3">
                <a
                  href={getWhatsAppUrl(
                    `Hello Etosmania Global Properties, I would like to request the subscription form, plot layout, and payment plan for *${project.name}* (${project.location}).`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-4 px-5 rounded-xl bg-[#25D366] hover:bg-[#20BD5A] text-white font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg"
                >
                  <MessageCircle className="w-4 h-4 fill-white" />
                  <span>Request Subscription Pack</span>
                </a>

                <button
                  onClick={() => openInspectionModal({ id: project.id, title: project.name })}
                  className="w-full py-4 px-5 rounded-xl bg-[#FACC15] hover:bg-[#EAB308] text-[#07142B] font-extrabold text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Calendar className="w-4 h-4 text-[#07142B]" />
                  <span>Book Free Estate Inspection</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <LightboxModal
        images={galleryImages}
        currentIndex={photoIndex}
        isOpen={lightboxOpen}
        onClose={() => setLightboxOpen(false)}
        onPrev={() =>
          setPhotoIndex((prev) => (prev === 0 ? galleryImages.length - 1 : prev - 1))
        }
        onNext={() =>
          setPhotoIndex((prev) => (prev === galleryImages.length - 1 ? 0 : prev + 1))
        }
        title={project.name}
      />
    </div>
  );
};
