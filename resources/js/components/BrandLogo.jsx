const SIZE_MAP = {
  sm: { width: '2.25rem', height: '1.85rem' },
  md: { width: '2.75rem', height: '2.25rem' },
  lg: { width: '5.5rem', height: '4.5rem' },
};

export default function BrandLogo({ size = 'md', alt = 'Logo PBM LSM', className = '', decorative = false }) {
  const dimensions = SIZE_MAP[size] ?? SIZE_MAP.md;

  return (
    <span
      className={`brand-logo-badge d-inline-flex align-items-center justify-content-center flex-shrink-0 ${className}`.trim()}
      style={{
        width: dimensions.width,
        height: dimensions.height,
      }}
    >
      <img
        src="/images/logo.png"
        alt={decorative ? '' : alt}
        aria-hidden={decorative ? 'true' : undefined}
        className="brand-logo-img brand-logo-light w-100 h-100 object-fit-contain"
      />
      <img
        src="/images/logo-dark.png"
        alt={decorative ? '' : alt}
        aria-hidden={decorative ? 'true' : undefined}
        className="brand-logo-img brand-logo-dark w-100 h-100 object-fit-contain"
      />
    </span>
  );
}
