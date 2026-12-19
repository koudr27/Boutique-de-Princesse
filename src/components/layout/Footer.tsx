import { Mail, MapPin, Phone } from 'lucide-react';
import { BRAND_INFO } from '@/src/styles/tokens';

interface FooterProps {
  onNavigate: (path: string, sectionId?: string) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  return (
    <footer className="bg-[#180814] text-[#FFF9FB] border-t border-[#C9967F]/25 pb-20 md:pb-10 pt-14 lg:pt-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 pb-12 border-b border-[#C9967F]/25">
          {/* Brand Column */}
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center justify-center rounded-full bg-white p-0.5 border border-[#C9967F]/50 shrink-0">
                <img
                  src={BRAND_INFO.logoSrc}
                  alt="Boutique de Princesse"
                  width={48}
                  height={48}
                  className="w-12 h-12 rounded-full object-contain"
                />
              </span>
              <div>
                <p className="font-latin-display text-lg font-semibold text-[#FFF9FB]">
                  {BRAND_INFO.name}
                </p>
                <p className="text-xs text-[#F8DDEB]/80">{BRAND_INFO.tagline}</p>
              </div>
            </div>
            <p className="text-sm text-[#F8DDEB]/75 leading-relaxed">
              ملابس نسائية شبابية عصرية في الجزائر العاصمة، توصيل سريع مع {BRAND_INFO.deliveryPartner} والدفع عند الاستلام.
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="font-arabic-display text-lg font-bold text-[#FFF9FB] mb-4">
              روابط سريعة
            </h3>
            <ul className="space-y-2.5 text-sm text-[#F8DDEB]/80">
              <li>
                <a
                  href="/shop"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/shop');
                  }}
                  className="hover:text-[#F500BC] transition-colors"
                >
                  المتجر الكامل
                </a>
              </li>
              <li>
                <a
                  href="/#new-arrivals"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/', 'new-arrivals');
                  }}
                  className="hover:text-[#F500BC] transition-colors"
                >
                  جديدنا
                </a>
              </li>
              <li>
                <a
                  href="/#sale"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/', 'sale');
                  }}
                  className="hover:text-[#F500BC] transition-colors"
                >
                  التخفيضات
                </a>
              </li>
              <li>
                <a
                  href="/stores"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/stores');
                  }}
                  className="hover:text-[#F500BC] transition-colors"
                >
                  فروعنا
                </a>
              </li>
              <li>
                <a
                  href="/delivery"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/delivery');
                  }}
                  className="hover:text-[#F500BC] transition-colors"
                >
                  التوصيل والأسئلة
                </a>
              </li>
              <li>
                <a
                  href="/track"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/track');
                  }}
                  className="hover:text-[#F500BC] transition-colors"
                >
                  تتبع الطلب
                </a>
              </li>
            </ul>
          </div>

          {/* Contact & Branches */}
          <div>
            <h3 className="font-arabic-display text-lg font-bold text-[#FFF9FB] mb-4">
              معلومات التواصل
            </h3>
            <ul className="space-y-3 text-sm text-[#F8DDEB]/80">
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#C9967F] shrink-0 mt-1" />
                <span>باب الواد (مركز تريولي) · بلكور (أول ماي)، الجزائر العاصمة</span>
              </li>
              <li className="flex items-center gap-2.5 tabular-nums">
                <Phone className="w-4 h-4 text-[#C9967F] shrink-0" />
                <a href="tel:0670930671" className="hover:text-[#F500BC] transition-colors">
                  0670930671
                </a>
                <span aria-hidden="true">·</span>
                <a href="tel:0698800827" className="hover:text-[#F500BC] transition-colors">
                  0698800827
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-[#C9967F] shrink-0" />
                <a
                  href={`mailto:${BRAND_INFO.email}`}
                  className="hover:text-[#F500BC] transition-colors truncate"
                >
                  {BRAND_INFO.email}
                </a>
              </li>
            </ul>
          </div>

          {/* Social */}
          <div>
            <h3 className="font-arabic-display text-lg font-bold text-[#FFF9FB] mb-4">
              تابعينا يا أميرة
            </h3>
            <p className="text-xs text-[#F8DDEB]/70 mb-3">
              {BRAND_INFO.instagramFollowers}
            </p>
            <div className="flex flex-col gap-2 text-sm text-[#F8DDEB]/85">
              <a
                href={BRAND_INFO.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#F500BC] transition-colors"
              >
                إنستغرام · {BRAND_INFO.instagramHandle}
              </a>
              <a
                href={BRAND_INFO.tiktokUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#F500BC] transition-colors"
              >
                تيك توك · @boutique_de_princesse_
              </a>
              <a
                href={BRAND_INFO.facebookUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#F500BC] transition-colors"
              >
                فيسبوك · Boutique de Princesse
              </a>
            </div>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#F8DDEB]/65">
          <div className="flex flex-wrap items-center gap-3">
            <p>© {new Date().getFullYear()} Boutique de Princesse</p>
            <span aria-hidden="true">·</span>
            <a
              href="/privacy"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/privacy');
              }}
              className="hover:text-[#FFF9FB] transition-colors"
            >
              الخصوصية
            </a>
            <span aria-hidden="true">·</span>
            <a
              href="/terms"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/terms');
              }}
              className="hover:text-[#FFF9FB] transition-colors"
            >
              الشروط والأحكام
            </a>
            <span aria-hidden="true">·</span>
            <a
              href="/admin"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/admin');
              }}
              className="hover:text-[#F500BC] transition-colors"
            >
              الإدارة
            </a>
          </div>
          <p>{BRAND_INFO.demoBanner}</p>
        </div>
      </div>
    </footer>
  );
}
