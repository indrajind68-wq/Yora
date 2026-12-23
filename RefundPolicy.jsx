import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, RefreshCcw } from 'lucide-react';

const RefundPolicy = () => {
  return (
    <div className="page min-h-screen pb-12">
      <div className="container-app pt-12 max-w-5xl animate-fade-up">
        <Link to="/" className="inline-flex items-center gap-2 text-gold hover:text-gold-lt mb-8 transition-colors font-medium">
          <ArrowLeft size={18} /> Back to Home
        </Link>

        <div className="card-glass relative overflow-hidden">
          <div className="absolute top-0 right-0 p-8 opacity-5">
            <RefreshCcw size={200} />
          </div>
          
          <div className="relative z-10">
            <h1 className="text-4xl font-bold text-gold-gradient mb-4">Refund & Cancellation Policy</h1>
            <p className="text-muted mb-10 text-lg border-b border-border pb-6">
              This policy describes how refunds and cancellations are handled for purchases made on MyCarePe.
            </p>

            <div className="space-y-10">
              <section>
                <h2 className="text-2xl font-bold text-gold mb-4 flex items-center gap-3">
                  <span className="w-8 h-8 rounded-full bg-[var(--bg)] border border-gold flex items-center justify-center text-sm">1</span>
                  No Refund After Successful Service Delivery
                </h2>
                <p className="pl-11 text-muted leading-relaxed">
                  Once the service is successfully delivered, no refund will be provided. This includes (but is not limited to) completed
                  consultations, successful recharges, and any digital/instant services marked as successful.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-bold text-gold mb-4 flex items-center gap-3">
                  <span className="w-8 h-8 rounded-full bg-[var(--bg)] border border-gold flex items-center justify-center text-sm">2</span>
                  Failed Payment but Amount Deducted
                </h2>
                <ul className="list-disc pl-16 text-muted space-y-3 leading-relaxed">
                  <li>If a payment fails but the amount is deducted from your account, the refund will be processed within 5–7 working days.</li>
                  <li>Refunds will be processed to the original payment method used during the transaction.</li>
                  <li>Refund timelines may vary depending on your bank/payment provider policies.</li>
                </ul>
              </section>

              <section>
                <h2 className="text-2xl font-bold text-gold mb-4 flex items-center gap-3">
                  <span className="w-8 h-8 rounded-full bg-[var(--bg)] border border-gold flex items-center justify-center text-sm">3</span>
                  Cancellations
                </h2>
                <p className="pl-11 text-muted leading-relaxed">
                  Cancellations (if applicable to a specific service) are considered only before the service is initiated or successfully
                  delivered. If a cancellation is accepted, any eligible refund will be processed as per this policy.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-bold text-gold mb-4 flex items-center gap-3">
                  <span className="w-8 h-8 rounded-full bg-[var(--bg)] border border-gold flex items-center justify-center text-sm">4</span>
                  Contact
                </h2>
                <p className="pl-11 text-muted leading-relaxed">
                  For refund-related queries, contact us at <a href="mailto:info@mycarepe.com" className="text-gold hover:underline">info@mycarepe.com</a> and share your
                  transaction details, consultation ID, and reason for the refund request.
                </p>
              </section>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RefundPolicy;












