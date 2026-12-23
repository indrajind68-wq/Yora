import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Scale } from 'lucide-react';

const TermsAndConditions = () => {
  return (
    <div className="page min-h-screen pb-12">
      <div className="container-app pt-12 max-w-5xl animate-fade-up">
        <Link to="/" className="inline-flex items-center gap-2 text-gold hover:text-gold-lt mb-8 transition-colors font-medium">
          <ArrowLeft size={18} /> Back to Home
        </Link>

        <div className="card-glass relative overflow-hidden">
          <div className="absolute top-0 right-0 p-8 opacity-5">
            <Scale size={200} />
          </div>
          
          <div className="relative z-10">
            <h1 className="text-4xl font-bold text-gold-gradient mb-4">Terms & Conditions</h1>
            <p className="text-muted mb-10 text-lg border-b border-border pb-6">
              These Terms & Conditions ("Terms") govern your access to and use of MyCarePe
              ("Platform", "we", "us", or "our"). By accessing or using the Platform, you agree to these Terms.
            </p>

            <div className="space-y-10">
              <section>
                <h2 className="text-2xl font-bold text-gold mb-4 flex items-center gap-3">
                  <span className="w-8 h-8 rounded-full bg-[var(--bg)] border border-gold flex items-center justify-center text-sm">1</span>
                  User Eligibility
                </h2>
                <ul className="list-disc pl-14 text-muted space-y-3 leading-relaxed">
                  <li>You must be at least 18 years old (or the age of majority in your jurisdiction) to use the Platform.</li>
                  <li>You agree to provide accurate, current, and complete information during registration and keep it updated.</li>
                  <li>You are responsible for maintaining the confidentiality of your account credentials.</li>
                </ul>
              </section>

              <section>
                <h2 className="text-2xl font-bold text-gold mb-4 flex items-center gap-3">
                  <span className="w-8 h-8 rounded-full bg-[var(--bg)] border border-gold flex items-center justify-center text-sm">2</span>
                  Proper Usage of the Platform
                </h2>
                <ul className="list-disc pl-14 text-muted space-y-3 leading-relaxed">
                  <li>Use the Platform only for lawful purposes and in accordance with these Terms.</li>
                  <li>Do not misuse the Platform, including attempting unauthorized access, introducing malware, or interfering with services.</li>
                  <li>Do not engage in fraudulent activity, including fraudulent payments, chargebacks without cause, or identity misrepresentation.</li>
                </ul>
              </section>

              <section>
                <h2 className="text-2xl font-bold text-gold mb-4 flex items-center gap-3">
                  <span className="w-8 h-8 rounded-full bg-[var(--bg)] border border-gold flex items-center justify-center text-sm">3</span>
                  Payments & Transactions
                </h2>
                <ul className="list-disc pl-14 text-muted space-y-3 leading-relaxed">
                  <li>Payments on the Platform are processed through third-party payment gateway partners (e.g., UPI, cards, net banking).</li>
                  <li>You authorize us and/or our payment partners to process payments for services you purchase. Transaction success depends on the payment gateway, banking networks, and other third-party systems.</li>
                  <li>Prices, applicable fees, and taxes (if any) will be displayed at the time of payment.</li>
                  <li>For refunds or failed transactions, refer to our Refund & Cancellation Policy.</li>
                </ul>
              </section>

              <section>
                <h2 className="text-2xl font-bold text-gold mb-4 flex items-center gap-3">
                  <span className="w-8 h-8 rounded-full bg-[var(--bg)] border border-gold flex items-center justify-center text-sm">4</span>
                  Service Limitations
                </h2>
                <ul className="list-disc pl-14 text-muted space-y-3 leading-relaxed">
                  <li>The Platform may be unavailable at times due to maintenance, upgrades, or unforeseen technical issues.</li>
                  <li>We do not guarantee uninterrupted, timely, secure, or error-free operation.</li>
                  <li>Professional consultations are provided by independent professionals. We do not guarantee outcomes, accuracy, or suitability of any advice provided by professionals.</li>
                </ul>
              </section>

              <section>
                <h2 className="text-2xl font-bold text-gold mb-4 flex items-center gap-3">
                  <span className="w-8 h-8 rounded-full bg-[var(--bg)] border border-gold flex items-center justify-center text-sm">5</span>
                  Liability Disclaimer
                </h2>
                <ul className="list-disc pl-14 text-muted space-y-3 leading-relaxed">
                  <li>The Platform is provided on an "as is" and "as available" basis.</li>
                  <li>To the maximum extent permitted by law, we disclaim all warranties and will not be liable for any indirect, incidental, special, consequential, or punitive damages arising from your use of the Platform.</li>
                  <li>You are solely responsible for decisions made based on information or services obtained through the Platform.</li>
                </ul>
              </section>

              <section>
                <h2 className="text-2xl font-bold text-gold mb-4 flex items-center gap-3">
                  <span className="w-8 h-8 rounded-full bg-[var(--bg)] border border-gold flex items-center justify-center text-sm">6</span>
                  Changes & Contact
                </h2>
                <div className="pl-11 text-muted space-y-4">
                  <p>
                    We may update these Terms from time to time. Continued use of the Platform after changes are posted constitutes acceptance of the updated Terms.
                  </p>
                  <p>
                    For questions about these Terms, contact us at <a href="mailto:info@mycarepe.com" className="text-gold hover:underline">info@mycarepe.com</a>.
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

export default TermsAndConditions;












