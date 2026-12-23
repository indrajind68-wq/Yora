import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ShieldCheck } from 'lucide-react';

const PrivacyPolicy = () => {
  return (
    <div className="page min-h-screen pb-12">
      <div className="container-app pt-12 max-w-5xl animate-fade-up">
        <Link to="/" className="inline-flex items-center gap-2 text-gold hover:text-gold-lt mb-8 transition-colors font-medium">
          <ArrowLeft size={18} /> Back to Home
        </Link>

        <div className="card-glass relative overflow-hidden">
          <div className="absolute top-0 right-0 p-8 opacity-5">
            <ShieldCheck size={200} />
          </div>
          
          <div className="relative z-10">
            <h1 className="text-4xl font-bold text-gold-gradient mb-4">Privacy Policy</h1>
            <p className="text-muted mb-10 text-lg border-b border-border pb-6">
              This Privacy Policy explains how MyCarePe collects, uses, stores, and shares your information when you use our Platform.
            </p>

            <div className="space-y-10">
              <section>
                <h2 className="text-2xl font-bold text-gold mb-4 flex items-center gap-3">
                  <span className="w-8 h-8 rounded-full bg-[var(--bg)] border border-gold flex items-center justify-center text-sm">1</span>
                  Information We Collect
                </h2>
                <p className="pl-11 text-muted mb-3">We may collect the following types of information:</p>
                <ul className="list-disc pl-16 text-muted space-y-3 leading-relaxed">
                  <li>Personal details such as name, email address, phone number, and profile information.</li>
                  <li>Account and authentication details (e.g., login identifiers) required to provide access to the Platform.</li>
                  <li>Transaction-related details such as order/transaction IDs, payment status, and timestamps.</li>
                  <li>Device and usage information such as IP address, browser type, and activity logs for security and analytics.</li>
                </ul>
                <div className="pl-11 mt-4 p-4 bg-[var(--bg-2)] border border-gold/20 rounded-lg text-sm text-muted">
                  <strong className="text-gold">Note:</strong> Payment card/UPI credentials are handled by third-party payment gateways. We do not intentionally store your complete card number, CVV, or UPI PIN on our servers.
                </div>
              </section>

              <section>
                <h2 className="text-2xl font-bold text-gold mb-4 flex items-center gap-3">
                  <span className="w-8 h-8 rounded-full bg-[var(--bg)] border border-gold flex items-center justify-center text-sm">2</span>
                  How We Store Data
                </h2>
                <ul className="list-disc pl-16 text-muted space-y-3 leading-relaxed">
                  <li>Your data is stored on secured servers and/or cloud infrastructure with restricted access controls.</li>
                  <li>We retain information only as long as necessary for providing services, complying with legal obligations, and resolving disputes.</li>
                </ul>
              </section>

              <section>
                <h2 className="text-2xl font-bold text-gold mb-4 flex items-center gap-3">
                  <span className="w-8 h-8 rounded-full bg-[var(--bg)] border border-gold flex items-center justify-center text-sm">3</span>
                  How We Use Data
                </h2>
                <ul className="list-disc pl-16 text-muted space-y-3 leading-relaxed">
                  <li>To create and manage your account and provide Platform features.</li>
                  <li>To process transactions, confirmations, and service delivery.</li>
                  <li>To provide customer support and respond to queries.</li>
                  <li>To improve performance, security, and user experience.</li>
                  <li>To comply with applicable laws and enforce our Terms.</li>
                </ul>
              </section>

              <section>
                <h2 className="text-2xl font-bold text-gold mb-4 flex items-center gap-3">
                  <span className="w-8 h-8 rounded-full bg-[var(--bg)] border border-gold flex items-center justify-center text-sm">4</span>
                  Sharing With Third Parties
                </h2>
                <p className="pl-11 text-muted mb-3">We may share limited information with:</p>
                <ul className="list-disc pl-16 text-muted space-y-3 leading-relaxed">
                  <li>Payment gateway providers (e.g., Razorpay, PhonePe) to process payments and verify transactions.</li>
                  <li>Service providers who help operate the Platform (hosting, monitoring, analytics), under appropriate confidentiality obligations.</li>
                  <li>Law enforcement or regulators if required by law or to protect our legal rights.</li>
                </ul>
              </section>

              <section>
                <h2 className="text-2xl font-bold text-gold mb-4 flex items-center gap-3">
                  <span className="w-8 h-8 rounded-full bg-[var(--bg)] border border-gold flex items-center justify-center text-sm">5</span>
                  Data Security & Contact
                </h2>
                <div className="pl-11 text-muted space-y-4">
                  <p>
                    We implement reasonable technical and organizational measures to protect your data against unauthorized access, alteration, disclosure, or destruction. However, no method of transmission or storage is 100% secure.
                  </p>
                  <p>
                    If you have questions about this Privacy Policy, contact us at <a href="mailto:info@mycarepe.com" className="text-gold hover:underline">info@mycarepe.com</a>.
                  </p>
                </div>
              </section>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PrivacyPolicy;












