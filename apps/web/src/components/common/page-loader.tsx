import { WaveLoader } from '@/components/modules/shared/loading-state';

export function PageLoader() {
  return (
    <div className="fixed inset-0 flex items-center justify-center">
      <WaveLoader theme="munin" size="md" />
    </div>
  );
}
