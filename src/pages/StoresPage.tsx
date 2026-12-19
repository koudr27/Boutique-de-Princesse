import { BranchesSection } from '@/src/components/sections/BranchesSection';
import { CrownDivider } from '@/src/components/motion/MotionPrimitives';
import { BRAND_INFO } from '@/src/styles/tokens';

export function StoresPage() {
  return (
    <main className="pt-24 pb-16 bg-[#FFF9FB] min-h-screen">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-4">
        <CrownDivider title="محلاتنا في الجزائر العاصمة" />
        <p className="text-base text-[#4A2640] max-w-2xl mb-4">
          يسعدنا استقبالكِ في فروع {BRAND_INFO.name} لاكتشاف التشكيلات الجديدة مباشرة وتجربة المقاسات.
        </p>
      </div>
      <BranchesSection />
    </main>
  );
}
