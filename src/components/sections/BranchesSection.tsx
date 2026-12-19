import { motion, useReducedMotion } from 'motion/react';
import { Clock, MapPin, MessageCircle, Navigation, Phone } from 'lucide-react';
import {
  CrownDivider,
  SectionReveal,
  StaggerCard,
} from '@/src/components/motion/MotionPrimitives';
import { BRAND_INFO, MOTION } from '@/src/styles/tokens';

export function BranchesSection() {
  const prefersReduced = useReducedMotion();

  return (
    <section
      id="branches"
      className="scroll-mt-24 py-16 lg:py-[104px] border-t border-[#C9967F]/25 bg-[#F8DDEB]/25"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionReveal>
          <CrownDivider title="محلاتنا في الجزائر العاصمة" />
        </SectionReveal>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-10">
          {BRAND_INFO.branches.map((branch, idx) => (
            <StaggerCard key={branch.id} index={idx}>
              <motion.article
                whileHover={prefersReduced ? undefined : { y: -4 }}
                transition={{ duration: 0.22, ease: MOTION.ease }}
                className="h-full rounded-2xl border border-[#C9967F]/40 hover:border-[#F500BC]/50 bg-[#FFF9FB] p-6 sm:p-8 flex flex-col justify-between gap-6 transition-all duration-300 hover:shadow-md"
              >
                <div className="space-y-4">
                  <h3 className="font-arabic-display text-2xl font-bold text-[#2A1022]">
                    {branch.name}
                  </h3>

                  <div className="space-y-2.5 text-sm sm:text-base text-[#4A2640]">
                    <p className="flex items-start gap-2.5">
                      <MapPin className="w-4 h-4 text-[#F500BC] shrink-0 mt-1.5" />
                      <span>{branch.address}</span>
                    </p>
                    <p className="flex items-start gap-2.5">
                      <Clock className="w-4 h-4 text-[#C9967F] shrink-0 mt-1.5" />
                      <span>{branch.hours}</span>
                    </p>
                    <p className="flex items-center gap-2.5 tabular-nums">
                      <Phone className="w-4 h-4 text-[#C9967F] shrink-0" />
                      <span dir="ltr">{branch.phoneDisplay}</span>
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-[#C9967F]/25">
                  <a
                    href={branch.phoneHref}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#2A1022] hover:bg-[#F500BC] text-white text-sm font-semibold transition-colors"
                  >
                    <Phone className="w-4 h-4" />
                    <span>اتصال</span>
                  </a>

                  {branch.whatsappHref && (
                    <a
                      href={branch.whatsappHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-[#C9967F]/60 hover:border-[#F500BC] text-[#2A1022] text-sm font-medium transition-colors"
                    >
                      <MessageCircle className="w-4 h-4 text-[#F500BC]" />
                      <span>واتساب</span>
                    </a>
                  )}

                  <a
                    href={branch.mapsHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-[#C9967F]/60 hover:border-[#2A1022] text-[#2A1022] text-sm font-medium transition-colors"
                  >
                    <Navigation className="w-4 h-4 text-[#C9967F]" />
                    <span>الاتجاهات</span>
                  </a>
                </div>
              </motion.article>
            </StaggerCard>
          ))}
        </div>
      </div>
    </section>
  );
}
