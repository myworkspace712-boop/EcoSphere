import React, { useState } from 'react';
import { 
  Leaf, 
  Globe, 
  ShieldCheck, 
  HeartHandshake, 
  PackageCheck, 
  CheckCircle, 
  ArrowRight,
  Mail,
  Recycle,
  Cookie
} from 'lucide-react';
import { useApp, ViewType } from '../../context/AppContext';

export const Footer: React.FC = () => {
  const { setCurrentView, setIsCookieSettingsOpen, stats, showToast } = useApp();
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const handlePolicyLinkClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    view: ViewType
  ) => {
    if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0) {
      e.preventDefault();
      setCurrentView(view);
    }
  };

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !email.includes('@')) {
      showToast('Invalid Email', 'Please enter a valid email address.', 'warning');
      return;
    }
    setSubscribed(true);
    showToast('Subscribed! 🌱', `Thank you for subscribing, ${email}. You'll receive our latest verified eco maker updates.`, 'success');
    setEmail('');
  };

  return (
    <footer className="bg-forest-950 text-stone-300 border-t border-forest-900 mt-20 relative overflow-hidden">
      {/* Decorative leaf watermarks */}
      <div className="absolute top-0 right-0 w-96 h-96 bg-emerald-600/5 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20"></div>
      <div className="absolute bottom-0 left-0 w-96 h-96 bg-sage-500/5 rounded-full blur-3xl pointer-events-none -ml-20 -mb-20"></div>

      {/* Trust & Guarantee Banner */}
      <div className="border-b border-forest-800/80 bg-forest-900/60 py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="flex items-start gap-3.5">
            <div className="p-2.5 rounded-xl bg-forest-800/80 text-emerald-400 border border-forest-700/60">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-white uppercase tracking-wider">100% Verified Eco Brands</h4>
              <p className="text-xs text-stone-400 mt-1">
                Every business is an active, verified registered company adhering to zero greenwashing laws.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5">
            <div className="p-2.5 rounded-xl bg-forest-800/80 text-emerald-400 border border-forest-700/60">
              <Globe className="w-6 h-6" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-white uppercase tracking-wider">Worldwide Green Shipping</h4>
              <p className="text-xs text-stone-400 mt-1">
                100% carbon-neutral parcel transport via DHL GoGreen and Sendle to over 45 international countries.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5">
            <div className="p-2.5 rounded-xl bg-forest-800/80 text-emerald-400 border border-forest-700/60">
              <Recycle className="w-6 h-6" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-white uppercase tracking-wider">Plastic-Free Parcels</h4>
              <p className="text-xs text-stone-400 mt-1">
                Shipped in mushroom mycelium, compostable cornstarch tape, and 100% post-consumer cardboard.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5">
            <div className="p-2.5 rounded-xl bg-forest-800/80 text-emerald-400 border border-forest-700/60">
              <Leaf className="w-6 h-6" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-white uppercase tracking-wider">Planetary Impact</h4>
              <p className="text-xs text-stone-400 mt-1">
                Over <strong className="text-emerald-300">{(stats.plasticSavedLbsCumulative).toLocaleString()} lbs</strong> of ocean plastic eliminated and <strong className="text-emerald-300">{(stats.co2OffsetKgCumulative).toLocaleString()} kg</strong> of CO₂ avoided.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Footer Links */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-10">
          {/* Brand Vision & Mission */}
          <div className="lg:col-span-2">
            <div className="flex items-center gap-2.5">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="#16a34a" className="w-9 h-9" aria-hidden="true">
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.95-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z" />
              </svg>
              <span className="font-serif text-2xl font-bold text-white tracking-tight">
                Eco-Sphere
              </span>
            </div>
            <p className="text-xs text-stone-400 mt-4 leading-relaxed max-w-md">
              The premier global gateway for strictly verified sustainable companies. We connect discerning shoppers worldwide with verified zero-waste innovators, B-Corps, and ethical artisans.
            </p>

            {/* Newsletter */}
            <div className="mt-6 bg-forest-900/70 p-4 rounded-xl border border-forest-800 max-w-md">
              <p className="text-xs font-semibold text-emerald-300 flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5" />
                Subscribe for Verified Eco Updates
              </p>
              <form onSubmit={handleSubscribe} className="mt-2.5 flex items-center gap-2">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email..."
                  className="bg-forest-950/80 text-white placeholder-stone-500 text-xs px-3 py-2 rounded-lg border border-forest-700 focus:outline-none focus:border-emerald-500 flex-1"
                />
                <button
                  type="submit"
                  className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold px-3.5 py-2 rounded-lg transition flex items-center gap-1"
                >
                  Join
                </button>
              </form>
            </div>
          </div>

          {/* Catalog Categories */}
          <div>
            <h5 className="text-xs font-bold uppercase tracking-wider text-emerald-400 mb-4">Eco Categories</h5>
            <ul className="space-y-2 text-xs text-stone-400">
              <li><button onClick={() => setCurrentView('store')} className="hover:text-white transition">Zero Waste Essentials</button></li>
              <li><button onClick={() => setCurrentView('store')} className="hover:text-white transition">Eco Home & Kitchen</button></li>
              <li><button onClick={() => setCurrentView('store')} className="hover:text-white transition">Botanical Cleaning Tablets</button></li>
              <li><button onClick={() => setCurrentView('store')} className="hover:text-white transition">Refillable Aluminum Bath</button></li>
              <li><button onClick={() => setCurrentView('store')} className="hover:text-white transition">Ocean Recycled Gear</button></li>
              <li><button onClick={() => setCurrentView('store')} className="hover:text-white transition">GOTS Organic Apparel</button></li>
            </ul>
          </div>

          {/* Vetting & Certifications */}
          <div>
            <h5 className="text-xs font-bold uppercase tracking-wider text-emerald-400 mb-4">Vetting & Standards</h5>
            <ul className="space-y-2 text-xs text-stone-400">
              <li><span className="text-stone-300">Certified B-Corporation Standard</span></li>
              <li><span className="text-stone-300">1% For The Planet Member</span></li>
              <li><span className="text-stone-300">Certified Organic & GOTS Certified</span></li>
              <li><span className="text-stone-300">Cradle to Cradle Gold Verification</span></li>
            </ul>
          </div>

          {/* Worldwide Destinations & Admin */}
          <div>
            <h5 className="text-xs font-bold uppercase tracking-wider text-emerald-400 mb-4">Global Reach & Admin</h5>
            <p className="text-xs text-stone-400 leading-relaxed mb-3">
              Direct shipping to UK, Germany, France, Japan, Australia, Canada, Netherlands, Singapore, and 35+ more countries.
            </p>
            <div className="pt-2 border-t border-forest-800">
              <button
                onClick={() => setCurrentView('admin')}
                className="w-full text-left bg-forest-900 hover:bg-forest-800 text-emerald-300 hover:text-white text-xs font-semibold px-3 py-2 rounded-lg border border-forest-700 transition flex items-center justify-between"
              >
                <span className="flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                  Admin Management
                </span>
                <ArrowRight className="w-3 h-3 text-emerald-400" />
              </button>
            </div>
          </div>
        </div>

        {/* Bottom copyright, legal links & certification marks */}
        <div className="mt-12 pt-6 border-t border-forest-900 flex flex-col gap-4 text-[11px] text-stone-500">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-center md:text-left">
              <span>© {new Date().getFullYear()} EcoSphere Inc. All rights reserved. Strictly certified eco-enterprises.</span>
            </div>
            <nav aria-label="Legal and cookie links" className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-stone-300">
              <a
                href="/terms"
                onClick={(e) => handlePolicyLinkClick(e, 'terms')}
                className="hover:text-emerald-300 underline-offset-2 hover:underline transition"
              >
                Terms of Service
              </a>
              <span className="text-forest-700" aria-hidden="true">•</span>
              <a
                href="/privacy"
                onClick={(e) => handlePolicyLinkClick(e, 'privacy')}
                className="hover:text-emerald-300 underline-offset-2 hover:underline transition"
              >
                Privacy Policy
              </a>
              <span className="text-forest-700" aria-hidden="true">•</span>
              <a
                href="/cookies"
                onClick={(e) => handlePolicyLinkClick(e, 'cookies')}
                className="hover:text-emerald-300 underline-offset-2 hover:underline transition"
              >
                Cookie Policy
              </a>
              <span className="text-forest-700" aria-hidden="true">•</span>
              <button
                type="button"
                onClick={() => setIsCookieSettingsOpen(true)}
                className="inline-flex items-center gap-1 text-emerald-300 hover:text-white transition font-medium"
              >
                <Cookie className="w-3 h-3" />
                <span>Cookie Preferences</span>
              </button>
            </nav>
          </div>
          <div className="flex flex-wrap items-center justify-center md:justify-end gap-4 text-stone-400">
            <span className="flex items-center gap-1"><CheckCircle className="w-3 h-3 text-emerald-400" /> 100% Eco Verified</span>
            <span className="flex items-center gap-1"><CheckCircle className="w-3 h-3 text-emerald-400" /> 0% Single-Use Plastics</span>
            <span className="flex items-center gap-1"><CheckCircle className="w-3 h-3 text-emerald-400" /> Worldwide Carbon Offset</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
