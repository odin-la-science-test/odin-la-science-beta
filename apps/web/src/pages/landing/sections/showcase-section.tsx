import { DeviceShowcase } from '../components';

export function ShowcaseSection() {
  return (
    <div data-section className="flex flex-col lg:min-h-dvh">
      <div data-block>
        <div
          data-anim-scale
          className="mx-auto max-w-xs px-4 sm:max-w-lg sm:px-6 lg:max-w-3xl lg:px-8"
        >
          <DeviceShowcase />
        </div>
      </div>
    </div>
  );
}
