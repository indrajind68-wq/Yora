import React from 'react';
import { Link } from 'react-router-dom';
import { Mail, Phone, MapPin, ArrowLeft, Info } from 'lucide-react';

const ContactUs = () => {
  return (
    <div className="page min-h-screen pb-12">
      <div className="container-app pt-12 max-w-5xl animate-fade-up">
        <Link to="/" className="inline-flex items-center gap-2 text-gold hover:text-gold-lt mb-8 transition-colors font-medium">
          <ArrowLeft size={18} /> Back to Home
        </Link>

        <div className="card-glass border-t-2 border-t-gold">
          <div className="text-center mb-10">
            <h1 className="text-4xl font-bold text-gold-gradient mb-4">Contact Us</h1>
            <p className="text-muted max-w-2xl mx-auto">
              We're here to help. Reach out to us for support, inquiries, or feedback using the details below. Our premium support team will get back to you promptly.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
            <div className="card hover:border-gold transition-colors text-center group">
              <div className="w-12 h-12 rounded-full bg-[var(--bg)] border border-border flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform">
                <Mail className="text-gold" size={24} />
              </div>
              <h2 className="text-lg font-semibold text-gold mb-2">Email</h2>
              <a href="mailto:info@mycarepe.com" className="text-muted hover:text-gold transition-colors block break-all">
                info@mycarepe.com
              </a>
            </div>

            <div className="card hover:border-gold transition-colors text-center group">
              <div className="w-12 h-12 rounded-full bg-[var(--bg)] border border-border flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform">
                <Phone className="text-gold" size={24} />
              </div>
              <h2 className="text-lg font-semibold text-gold mb-2">Phone</h2>
              <a href="tel:+916386224433" className="text-muted hover:text-gold transition-colors">
                +91 63862 24433
              </a>
            </div>

             <div className="card hover:border-gold transition-colors text-center group">
              <div className="w-12 h-12 rounded-full bg-[var(--bg)] border border-border flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform">
                <MapPin className="text-gold" size={24} />
              </div>
              <h2 className="text-lg font-semibold text-gold mb-2">Address</h2>
              <p className="text-muted text-sm leading-relaxed">
                Vml si pay pvt ltd<br />
                Flat No. 1, Ramleela Corner App<br />
                Madhuban Colony, Jadhav Colony<br />
                Panchavati, Nashik<br />
                Maharashtra – 422003<br />
                India
              </p>
            </div>
          </div>

          <div className="bg-[var(--bg-2)] border border-gold/20 rounded-xl p-6 flex gap-4 items-start">
            <Info className="text-gold flex-shrink-0 mt-1" size={24} />
            <p className="text-sm text-muted leading-relaxed">
              When contacting support, please include your registered phone/email and any relevant transaction ID to help us assist you faster and ensure a seamless experience.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ContactUs;












