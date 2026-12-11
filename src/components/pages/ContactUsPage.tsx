import React, { useState } from 'react';
import { Mail, MapPin, Clock, Send, CheckCircle2, MessageSquare } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const ContactUsPage: React.FC = () => {
  const { showToast, currentUser } = useApp();

  const [name, setName] = useState(currentUser?.name || '');
  const [email, setEmail] = useState(currentUser?.email || '');
  const [topic, setTopic] = useState('Order & Shipping Support');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) return;

    setSubmitted(true);
    showToast(
      'Message Received',
      `Thank you, ${name.trim()}! Our EcoSphere support team will reply to ${email.trim()} shortly.`,
      'success'
    );
    setMessage('');
  };

  return (
    <div className="animate-in fade-in duration-200">
      {/* Header Banner */}
      <section className="bg-forest-950 text-white border-b border-forest-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-14">
          <div className="max-w-2xl space-y-3">
            <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-emerald-300 bg-white/10 px-3 py-1 rounded-full border border-white/15">
              We&apos;re Here to Help
            </span>
            <h1 className="font-serif text-3xl sm:text-4xl font-bold tracking-tight text-white">
              Contact EcoSphere
            </h1>
            <p className="text-xs sm:text-sm text-stone-300 leading-relaxed">
              Questions about an order, international carbon-neutral delivery, or getting your eco-friendly brand audited for EcoSphere? Send us a note and our team will respond promptly.
            </p>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Contact Form */}
          <div className="lg:col-span-7 bg-white rounded-3xl p-6 sm:p-8 border border-stone-200 shadow-sm">
            {submitted ? (
              <div className="py-10 text-center space-y-4">
                <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-800 mx-auto flex items-center justify-center">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <h2 className="font-serif text-2xl font-bold text-forest-950">Thank You for Reaching Out!</h2>
                <p className="text-xs sm:text-sm text-stone-600 max-w-md mx-auto">
                  Your message regarding <strong>{topic}</strong> has been received. We typically respond within 1 business day.
                </p>
                <button
                  type="button"
                  onClick={() => setSubmitted(false)}
                  className="bg-forest-900 hover:bg-forest-800 text-white text-xs sm:text-sm font-bold px-5 py-2.5 rounded-xl transition"
                >
                  Send Another Message
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="space-y-1 pb-3 border-b border-stone-100">
                  <h2 className="font-serif text-xl font-bold text-forest-950 flex items-center gap-2">
                    <MessageSquare className="w-5 h-5 text-emerald-700" />
                    <span>Send Us a Message</span>
                  </h2>
                  <p className="text-xs text-stone-500">
                    Fill out the form below and a member of our sustainability support team will follow up.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-semibold text-stone-700 block mb-1.5">Full Name</label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Your full name"
                      className="w-full text-sm p-3 rounded-xl border border-stone-300 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 outline-none transition"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-stone-700 block mb-1.5">Email Address</label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full text-sm p-3 rounded-xl border border-stone-300 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 outline-none transition"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-stone-700 block mb-1.5">Topic</label>
                  <select
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    className="w-full text-sm p-3 rounded-xl border border-stone-300 bg-stone-50 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 outline-none transition"
                  >
                    <option value="Order & Shipping Support">Order &amp; Shipping Support</option>
                    <option value="Verified Brand Application">Verified Brand Application</option>
                    <option value="Product & Sustainability Inquiry">Product &amp; Sustainability Inquiry</option>
                    <option value="General Inquiry">General Inquiry</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-semibold text-stone-700 block mb-1.5">Message</label>
                  <textarea
                    required
                    rows={5}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="How can we help you today?"
                    className="w-full text-sm p-3 rounded-xl border border-stone-300 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 outline-none transition resize-y"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full bg-forest-900 hover:bg-forest-800 text-white font-bold text-sm py-3.5 px-5 rounded-xl shadow-md transition flex items-center justify-center gap-2"
                >
                  <Send className="w-4 h-4 text-emerald-300" />
                  <span>Send Message</span>
                </button>
              </form>
            )}
          </div>

          {/* Direct Contact Info Sidebar */}
          <aside className="lg:col-span-5 space-y-4">
            <div className="bg-white rounded-2xl p-6 border border-stone-200 shadow-sm space-y-5">
              <h3 className="font-serif text-lg font-bold text-forest-950">Direct Contact Details</h3>

              <div className="space-y-4 text-xs">
                <div className="flex items-start gap-3">
                  <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 shrink-0">
                    <Mail className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="font-bold text-stone-900">Customer &amp; Order Support</div>
                    <div className="text-stone-600 mt-0.5">support@ecosphere-market.com</div>
                    <div className="text-[11px] text-stone-400 mt-0.5">For order tracking, sub-orders &amp; returns</div>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 shrink-0">
                    <MapPin className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="font-bold text-stone-900">Global Marketplace</div>
                    <div className="text-stone-600 mt-0.5">Worldwide Eco Partner Network</div>
                    <div className="text-[11px] text-stone-400 mt-0.5">Serving 45+ international destinations</div>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 shrink-0">
                    <Clock className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="font-bold text-stone-900">Support Hours</div>
                    <div className="text-stone-600 mt-0.5">Monday – Friday, 9:00 AM – 6:00 PM UTC</div>
                    <div className="text-[11px] text-stone-400 mt-0.5">Average response time under 24 hours</div>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-emerald-50/80 rounded-2xl p-5 border border-emerald-200 text-xs text-emerald-950 space-y-2">
              <div className="font-bold">Are you a certified eco-friendly brand?</div>
              <p className="text-emerald-900/90 leading-relaxed">
                Select <strong>Verified Brand Application</strong> in the form and share your sustainability certifications (B-Corp, GOTS, Certified Organic, or Zero Waste) to start onboarding.
              </p>
            </div>
          </aside>
        </div>
      </section>
    </div>
  );
};
