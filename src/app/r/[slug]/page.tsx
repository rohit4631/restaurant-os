import Link from "next/link";
import { notFound } from "next/navigation";
import prisma from "@/lib/prisma";
import {
  Utensils,
  MapPin,
  Phone,
  Clock,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  Star,
  Award,
  ChevronRight,
  Flame,
  CheckCircle2,
  Heart,
  QrCode,
} from "lucide-react";

export const dynamic = "force-dynamic";

export default async function CustomerRestaurantHomePage({
  params,
}: {
  params: { slug: string };
}) {
  const tenant = await prisma.tenant.findUnique({
    where: { slug: params.slug },
    include: {
      restaurants: {
        include: {
          branches: true,
          settings: true,
          categories: {
            orderBy: { sortOrder: "asc" },
            include: {
              menuItems: {
                where: { isAvailable: true },
                orderBy: { sortOrder: "asc" },
                take: 6,
              },
            },
          },
        },
      },
    },
  });

  if (!tenant || !tenant.restaurants.length) {
    notFound();
  }

  const restaurant = tenant.restaurants[0];
  const branch = restaurant.branches[0];
  const cms: any = restaurant.cmsSettings || {};
  const primaryColor = restaurant.primaryColor || "#167C5A";
  const secondaryColor = restaurant.secondaryColor || "#D6A85F";

  // Gather signature items across categories
  const signatureItems = restaurant.categories
    .flatMap((c) => c.menuItems)
    .filter((it) => it.isBestseller || it.discountedPrice)
    .slice(0, 4);

  return (
    <div className="min-h-screen bg-white text-[#17231E] flex flex-col font-sans selection:bg-[#167C5A]/15 selection:text-[#167C5A]">
      {/* Top Header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#E8EEEA]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          {/* Logo & Brand */}
          <Link href={`/r/${params.slug}`} className="flex items-center gap-3.5 group">
            {restaurant.logoUrl ? (
              <img
                src={restaurant.logoUrl}
                alt={restaurant.name}
                className="w-12 h-12 rounded-2xl object-cover border border-[#E8EEEA] shadow-xs group-hover:scale-105 transition-transform"
              />
            ) : (
              <div
                className="w-12 h-12 rounded-2xl flex items-center justify-center text-white font-extrabold text-xl shadow-md transition-transform group-hover:scale-105"
                style={{ backgroundColor: primaryColor }}
              >
                {restaurant.name.charAt(0)}
              </div>
            )}
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-lg sm:text-xl tracking-tight text-[#17231E]">
                  {restaurant.name}
                </span>
                <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse"></span>
                  Open Today
                </span>
              </div>
              <p className="text-xs text-[#7A8580] truncate max-w-[200px] sm:max-w-sm">
                {restaurant.tagline || branch?.address}
              </p>
            </div>
          </Link>

          {/* Action CTAs */}
          <div className="flex items-center gap-3">
            <Link
              href={`/r/${params.slug}/menu?table=bi-t01-qr`}
              className="hidden md:inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#F8FAF9] hover:bg-slate-100 text-[#17231E] border border-[#E8EEEA] text-xs font-bold transition-colors"
            >
              <QrCode className="w-4 h-4 text-purple-600" />
              <span>Dine-in QR Scan</span>
            </Link>

            <Link
              href={`/r/${params.slug}/menu`}
              className="px-6 py-3 rounded-2xl text-white font-bold text-xs shadow-lg shadow-[#167C5A]/20 flex items-center gap-2 transition-all hover:-translate-y-0.5"
              style={{ backgroundColor: primaryColor }}
            >
              <span>Explore Digital Menu</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Showcase with High-Resolution Photography */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#FAFCFB] via-white to-white pt-8 pb-16 border-b border-[#E8EEEA]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Left Column: Editorial Headline & Badges */}
            <div className="lg:col-span-7 space-y-6">
              {/* Luxury Ribbon */}
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-[#D6A85F]/50 shadow-xs">
                <Star className="w-3.5 h-3.5 text-[#D6A85F] fill-[#D6A85F]" />
                <span className="text-xs font-bold text-[#17231E]">
                  4.9 Rating (640+ Verified Reviews)
                </span>
                <span className="w-1 h-1 rounded-full bg-slate-300"></span>
                <span className="text-[11px] font-semibold text-[#167C5A]">
                  Michelin Recommended Flavors
                </span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-[#17231E] tracking-tight leading-[1.12]">
                {cms.bannerTitle || "Handcrafted Culinary Dining, Redefined"}
              </h1>

              <p className="text-base sm:text-lg text-[#7A8580] leading-relaxed max-w-xl">
                {cms.bannerSubtitle ||
                  "Experience authentic recipes made from farm-sourced ingredients. Order seamlessly for contactless table dine-in, takeaway, or home delivery."}
              </p>

              {/* Badges Bar */}
              <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-[#17231E] pt-2">
                <div className="flex items-center gap-1.5 bg-white px-3 py-1.5 rounded-xl border border-[#E8EEEA] shadow-xs">
                  <Clock className="w-4 h-4 text-[#167C5A]" />
                  <span>Avg Prep: 15–20 Mins</span>
                </div>
                <div className="flex items-center gap-1.5 bg-white px-3 py-1.5 rounded-xl border border-[#E8EEEA] shadow-xs">
                  <ShieldCheck className="w-4 h-4 text-[#167C5A]" />
                  <span>100% Contactless Dine-In</span>
                </div>
                <div className="flex items-center gap-1.5 bg-white px-3 py-1.5 rounded-xl border border-[#E8EEEA] shadow-xs">
                  <Sparkles className="w-4 h-4 text-[#D6A85F]" />
                  <span>Fresh Artisanal Batch Daily</span>
                </div>
              </div>

              {/* CTAs */}
              <div className="flex flex-wrap items-center gap-3 pt-4">
                <Link
                  href={`/r/${params.slug}/menu`}
                  className="px-8 py-4 rounded-2xl text-white font-extrabold text-sm shadow-xl shadow-[#167C5A]/25 flex items-center gap-2 transition-transform hover:-translate-y-0.5"
                  style={{ backgroundColor: primaryColor }}
                >
                  <Utensils className="w-4 h-4" />
                  <span>View Full Menu & Order</span>
                </Link>

                <Link
                  href={`/r/${params.slug}/menu?table=bi-t01-qr`}
                  className="px-6 py-4 rounded-2xl bg-white hover:bg-[#FAFCFB] text-[#17231E] font-bold text-sm border border-[#E8EEEA] shadow-xs flex items-center gap-2 transition-colors"
                >
                  <QrCode className="w-4 h-4 text-purple-600" />
                  <span>Scan Table QR Code</span>
                </Link>
              </div>
            </div>

            {/* Right Column: Hero High-Res Food Photography Montage */}
            <div className="lg:col-span-5 relative">
              <div className="relative mx-auto max-w-md lg:max-w-none">
                {/* Main Hero Image */}
                <div className="rounded-3xl overflow-hidden shadow-2xl border-4 border-white bg-slate-100 aspect-[4/3] relative">
                  <img
                    src={
                      restaurant.coverImageUrl ||
                      "https://images.unsplash.com/photo-1513104890138-7c749659a591?w=1200&auto=format&fit=crop"
                    }
                    alt={restaurant.name}
                    className="w-full h-full object-cover transition-transform duration-700 hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent"></div>

                  <div className="absolute bottom-4 left-4 right-4 text-white">
                    <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-[#167C5A] text-white">
                      Today's Recommendation
                    </span>
                    <h3 className="text-base font-extrabold text-white mt-1 drop-shadow-sm">
                      {signatureItems[0]?.name || "Artisanal Chef Specialties"}
                    </h3>
                  </div>
                </div>

                {/* Floating Micro-Badge */}
                <div className="absolute -top-4 -right-4 bg-white/95 backdrop-blur-md p-3.5 rounded-2xl shadow-xl border border-[#E8EEEA] hidden sm:flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-gold-50 border border-[#D6A85F]/30 flex items-center justify-center text-[#D6A85F]">
                    <Award className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-xs font-extrabold text-[#17231E]">Gourmet Excellence</div>
                    <div className="text-[11px] text-[#7A8580]">Highest Culinary Standards</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Signature Dishes Showcase */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#167C5A] mb-1">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Culinary Masterpieces</span>
              </div>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-[#17231E] tracking-tight">
                Signature Menu Selections
              </h2>
            </div>

            <Link
              href={`/r/${params.slug}/menu`}
              className="text-xs font-bold text-[#167C5A] hover:underline flex items-center gap-1"
            >
              <span>Explore All {restaurant.categories?.length || 5} Categories</span>
              <ChevronRight className="w-4 h-4" />
            </Link>
          </div>

          {/* Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {signatureItems.map((item) => (
              <div
                key={item.id}
                className="group rounded-3xl bg-white border border-[#E8EEEA] shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col justify-between overflow-hidden hover:-translate-y-1"
              >
                <div>
                  {/* Image with Dietary & Bestseller Ribbon */}
                  <div className="relative aspect-[4/3] bg-slate-100 overflow-hidden">
                    {item.imageUrl ? (
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-[#F8FAF9] text-muted">
                        <Utensils className="w-8 h-8 opacity-30" />
                      </div>
                    )}

                    {/* Dietary badge */}
                    <div className="absolute top-3 left-3 bg-white/95 backdrop-blur-md px-2 py-1 rounded-lg shadow-sm border border-[#E8EEEA] flex items-center gap-1.5">
                      <span
                        className={`w-3.5 h-3.5 rounded-sm border flex items-center justify-center p-0.5 ${
                          item.foodType === "NON_VEG"
                            ? "border-red-600"
                            : item.foodType === "VEGAN"
                            ? "border-emerald-700"
                            : "border-green-600"
                        }`}
                      >
                        <span
                          className={`w-2 h-2 rounded-full ${
                            item.foodType === "NON_VEG"
                              ? "bg-red-600"
                              : item.foodType === "VEGAN"
                              ? "bg-emerald-700"
                              : "bg-green-600"
                          }`}
                        ></span>
                      </span>
                      <span className="text-[10px] font-bold text-[#17231E]">
                        {item.foodType === "NON_VEG"
                          ? "Non-Veg"
                          : item.foodType === "VEGAN"
                          ? "Vegan"
                          : "Veg"}
                      </span>
                    </div>

                    {item.isBestseller && (
                      <div className="absolute top-3 right-3 bg-[#D6A85F] text-white text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full shadow-sm">
                        ★ Bestseller
                      </div>
                    )}
                  </div>

                  {/* Body Content */}
                  <div className="p-5">
                    <h3 className="font-extrabold text-base text-[#17231E] group-hover:text-[#167C5A] transition-colors leading-snug">
                      {item.name}
                    </h3>
                    <p className="text-xs text-[#7A8580] line-clamp-2 mt-1.5 leading-relaxed">
                      {item.description || "Crafted fresh with the highest culinary standards."}
                    </p>
                  </div>
                </div>

                {/* Price and CTA */}
                <div className="p-5 pt-0 flex items-center justify-between border-t border-[#FAFCFB] mt-2">
                  <div>
                    <span className="text-lg font-black text-[#17231E]">
                      ₹{Number(item.discountedPrice || item.basePrice).toFixed(2)}
                    </span>
                    {item.discountedPrice && (
                      <span className="ml-1.5 text-xs text-[#7A8580] line-through">
                        ₹{Number(item.basePrice).toFixed(2)}
                      </span>
                    )}
                  </div>

                  <Link
                    href={`/r/${params.slug}/menu`}
                    className="px-4 py-2 rounded-xl text-white font-bold text-xs shadow-sm flex items-center gap-1 transition-all hover:scale-105"
                    style={{ backgroundColor: primaryColor }}
                  >
                    <span>Order</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Culinary Heritage & Story */}
      <section className="py-20 bg-[#FAFCFB] border-y border-[#E8EEEA]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-6 space-y-6">
              <span className="text-xs font-bold uppercase tracking-wider text-[#D6A85F]">
                Our Culinary Philosophy
              </span>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-[#17231E] tracking-tight">
                {cms.aboutHeading || "Authentic Craftsmanship, Zero Compromises"}
              </h2>
              <p className="text-sm text-[#7A8580] leading-relaxed">
                {restaurant.description ||
                  "From our multi-hour fermented sourdough bases to single-origin olive oils and hand-churned dairy, we honor culinary heritage with every single dish served."}
              </p>

              <div className="grid grid-cols-2 gap-4 pt-2">
                <div className="bg-white p-4 rounded-2xl border border-[#E8EEEA] shadow-xs">
                  <div className="text-2xl font-black text-[#167C5A]">100%</div>
                  <div className="text-xs font-bold text-[#17231E] mt-0.5">Farm Fresh Ingredients</div>
                  <p className="text-[11px] text-[#7A8580] mt-1">Delivered daily from certified regional growers</p>
                </div>

                <div className="bg-white p-4 rounded-2xl border border-[#E8EEEA] shadow-xs">
                  <div className="text-2xl font-black text-[#D6A85F]">4.9 ★</div>
                  <div className="text-xs font-bold text-[#17231E] mt-0.5">Guest Satisfaction</div>
                  <p className="text-[11px] text-[#7A8580] mt-1">Over 25,000+ happy dining guests served</p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 space-y-4">
              <div className="bg-white p-6 rounded-3xl border border-[#E8EEEA] shadow-sm space-y-4">
                <h3 className="font-extrabold text-sm text-[#17231E]">
                  Visit & Dine With Us
                </h3>
                <div className="space-y-3 text-xs text-[#17231E]">
                  <div className="flex items-start gap-3">
                    <MapPin className="w-4 h-4 text-[#167C5A] shrink-0 mt-0.5" />
                    <div>
                      <div className="font-bold">{branch?.name || "Flagship Dining Room"}</div>
                      <div className="text-[#7A8580]">{branch?.address}</div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <Clock className="w-4 h-4 text-[#167C5A] shrink-0" />
                    <div>
                      <span className="font-bold">Opening Hours: </span>
                      <span className="text-[#7A8580]">
                        {branch?.openingTime || "11:00"} – {branch?.closingTime || "23:30"} (Daily)
                      </span>
                    </div>
                  </div>

                  {branch?.phone && (
                    <div className="flex items-center gap-3">
                      <Phone className="w-4 h-4 text-[#167C5A] shrink-0" />
                      <div>
                        <span className="font-bold">Reservations & Direct Call: </span>
                        <span className="text-[#167C5A] font-semibold">{branch.phone}</span>
                      </div>
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-[#E8EEEA]">
                  <Link
                    href={`/r/${params.slug}/menu`}
                    className="w-full py-3 rounded-2xl text-white font-bold text-xs flex items-center justify-center gap-2"
                    style={{ backgroundColor: primaryColor }}
                  >
                    <span>Browse Live Menu & Order</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto border-t border-[#E8EEEA] bg-white py-12 text-xs text-[#7A8580]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="font-bold text-[#17231E]">{restaurant.name}</span>
            <span>•</span>
            <span>GSTIN: {restaurant.settings?.gstNumber || "Registered"}</span>
          </div>
          <p>© 2026 {restaurant.name}. Powered by RestaurantOS Cloud SaaS.</p>
        </div>
      </footer>
    </div>
  );
}
