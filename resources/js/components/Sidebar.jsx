import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Badge, Button, Collapse, Offcanvas, OverlayTrigger, Tooltip } from 'react-bootstrap';
import { createPortal } from 'react-dom';
import { NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getRoleMeta, MENU_ITEMS } from '../utils/roleRedirect';
import BrandLogo from './BrandLogo';

function SidebarTooltip({ show, label, children }) {
  if (!show) {
    return children;
  }

  return (
    <OverlayTrigger
      placement="right"
      delay={{ show: 80, hide: 40 }}
      overlay={
        <Tooltip id={`sidebar-tip-${label.replace(/[^a-zA-Z0-9]/g, '-').toLowerCase()}`}>
          {label}
        </Tooltip>
      }
    >
      {children}
    </OverlayTrigger>
  );
}

function getInitials(name = 'User') {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('') || 'US'
  );
}

function SidebarContent({ onNavigate, collapsed = false, onExpand }) {
  const { user, storageMode, hasRole, logout } = useAuth();
  const { pathname } = useLocation();
  const roleMeta = getRoleMeta(user?.role);

  const allowedMenuItems = MENU_ITEMS.filter((item) => hasRole(item.roles));
  const [openGroups, setOpenGroups] = useState(() => ({
    masters: pathname.startsWith('/masters'),
  }));
  const [hoveredGroup, setHoveredGroup] = useState(null);
  const [flyoutStyle, setFlyoutStyle] = useState({ top: 12, left: 76 });
  const hoverTimerRef = useRef(null);
  const triggerRefs = useRef({});
  const flyoutRef = useRef(null);

  const updateFlyoutPosition = useCallback((groupId) => {
    const targetId = groupId ?? hoveredGroup;
    if (!targetId) return;
    const triggerEl = triggerRefs.current[targetId];
    if (!triggerEl) return;

    const rect = triggerEl.getBoundingClientRect();
    const viewportHeight = window.innerHeight;
    const viewportPadding = 12;
    const menuEl = flyoutRef.current?.querySelector('.sidebar-hover-flyout-menu') || flyoutRef.current;
    const estimatedHeight = menuEl?.offsetHeight || 340;

    let top = rect.top;
    if (top + estimatedHeight > viewportHeight - viewportPadding) {
      top = Math.max(viewportPadding, viewportHeight - estimatedHeight - viewportPadding);
    }
    if (top < viewportPadding) {
      top = viewportPadding;
    }

    setFlyoutStyle({
      top: Math.round(top),
      left: Math.round(rect.right - 2),
    });
  }, [hoveredGroup]);

  const openHoverGroup = (groupId) => {
    if (hoverTimerRef.current) {
      clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = null;
    }
    updateFlyoutPosition(groupId);
    if (hoveredGroup === groupId) {
      return;
    }
    hoverTimerRef.current = setTimeout(() => {
      setHoveredGroup(groupId);
      updateFlyoutPosition(groupId);
    }, 40);
  };

  const closeHoverGroup = () => {
    if (hoverTimerRef.current) {
      clearTimeout(hoverTimerRef.current);
    }
    hoverTimerRef.current = setTimeout(() => {
      setHoveredGroup(null);
    }, 180);
  };

  useLayoutEffect(() => {
    if (collapsed && hoveredGroup) {
      updateFlyoutPosition(hoveredGroup);
    }
  }, [collapsed, hoveredGroup, updateFlyoutPosition]);

  useEffect(() => {
    if (!collapsed || !hoveredGroup) {
      return undefined;
    }
    const handleReposition = () => updateFlyoutPosition(hoveredGroup);
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setHoveredGroup(null);
      }
    };
    const handlePointerDown = (event) => {
      const triggerEl = triggerRefs.current[hoveredGroup];
      if (
        flyoutRef.current?.contains(event.target) ||
        triggerEl?.contains(event.target)
      ) {
        return;
      }
      setHoveredGroup(null);
    };

    window.addEventListener('scroll', handleReposition, true);
    window.addEventListener('resize', handleReposition);
    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('pointerdown', handlePointerDown);
    return () => {
      window.removeEventListener('scroll', handleReposition, true);
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [collapsed, hoveredGroup, updateFlyoutPosition]);

  useEffect(() => {
    if (!collapsed) {
      setHoveredGroup(null);
    }
  }, [collapsed, pathname]);

  useEffect(() => {
    return () => {
      if (hoverTimerRef.current) {
        clearTimeout(hoverTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (pathname.startsWith('/masters')) {
      setOpenGroups((prev) => (prev.masters ? prev : { ...prev, masters: true }));
    }
  }, [pathname]);

  const toggleGroup = (groupId) => {
    if (collapsed && onExpand) {
      onExpand();
      setOpenGroups((prev) => ({ ...prev, [groupId]: true }));
      return;
    }
    setOpenGroups((prev) => ({ ...prev, [groupId]: !prev[groupId] }));
  };

  return (
    <div className={`d-flex flex-column h-100 ${collapsed ? 'p-2' : 'p-3'}`}>
      <div
        className={`d-flex align-items-center ${
          collapsed ? 'justify-content-center px-0' : 'gap-2 px-2'
        } pb-3 mb-3 border-bottom`}
      >
        <BrandLogo size="md" alt="Logo PBM LSM" />
        {!collapsed && (
          <div className="min-w-0">
            <div className="fw-bold lh-sm text-truncate">PBM LSM</div>
            <small className="text-body-secondary text-truncate d-block">{roleMeta.label}</small>
          </div>
        )}
      </div>

      <nav aria-label="Navigasi utama" className="flex-grow-1 overflow-auto">
        <ul className="list-unstyled d-flex flex-column gap-1 mb-0">
          {allowedMenuItems.map((item) => {
            if (item.children?.length) {
              const isOpen = !collapsed && Boolean(openGroups[item.id]);
              const isParentActive = pathname.startsWith(item.path);

              if (collapsed) {
                const isHovered = hoveredGroup === item.id;
                return (
                  <li
                    key={item.id}
                    onMouseEnter={() => openHoverGroup(item.id)}
                    onMouseLeave={closeHoverGroup}
                  >
                    <button
                      ref={(el) => {
                        triggerRefs.current[item.id] = el;
                      }}
                      type="button"
                      aria-label={item.label}
                      aria-expanded={isHovered}
                      onFocus={() => openHoverGroup(item.id)}
                      onClick={() => openHoverGroup(item.id)}
                      className={`nav-link-item w-100 border-0 bg-transparent justify-content-center ${
                        isParentActive ? 'active' : ''
                      }`}
                    >
                      <i className={`bi ${item.icon}`} aria-hidden="true" />
                    </button>

                    {isHovered &&
                      createPortal(
                        <div
                          ref={flyoutRef}
                          onMouseEnter={() => openHoverGroup(item.id)}
                          onMouseLeave={closeHoverGroup}
                          className="sidebar-hover-flyout-wrapper"
                          style={{
                            position: 'fixed',
                            top: `${flyoutStyle.top}px`,
                            left: `${flyoutStyle.left}px`,
                            paddingLeft: '10px',
                            zIndex: 1085,
                          }}
                        >
                          <div
                            role="menu"
                            aria-label={item.label}
                            className="sidebar-hover-flyout-menu dropdown-menu show shadow-lg border py-1 position-static d-block"
                            style={{
                              minWidth: '220px',
                              maxWidth: 'calc(100vw - 96px)',
                              maxHeight: 'calc(100dvh - 24px)',
                              overflowY: 'auto',
                            }}
                          >
                            <div className="dropdown-header fw-semibold">{item.label}</div>
                            {item.children.map((child) => (
                              <NavLink
                                key={child.id}
                                to={child.path}
                                onClick={() => {
                                  setHoveredGroup(null);
                                  onNavigate?.();
                                }}
                                className={({ isActive }) =>
                                  `dropdown-item d-flex align-items-center gap-2 py-2 ${isActive ? 'active' : ''}`
                                }
                              >
                                <i className={`bi ${child.icon}`} aria-hidden="true" />
                                <span>{child.label}</span>
                              </NavLink>
                            ))}
                          </div>
                        </div>,
                        document.body,
                      )}
                  </li>
                );
              }

              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => toggleGroup(item.id)}
                    aria-expanded={isOpen}
                    className={`nav-link-item w-100 border-0 bg-transparent text-start justify-content-between ${
                      isParentActive ? 'active' : ''
                    }`}
                  >
                    <span className="d-flex align-items-center gap-3 min-w-0">
                      <i className={`bi ${item.icon}`} aria-hidden="true" />
                      <span className="text-truncate">{item.label}</span>
                    </span>
                    <i
                      className={`bi ${isOpen ? 'bi-chevron-down' : 'bi-chevron-right'} small`}
                      aria-hidden="true"
                    />
                  </button>
                  <Collapse in={isOpen}>
                    <div>
                      <ul className="list-unstyled d-flex flex-column gap-1 ps-3 mt-1 mb-0">
                        {item.children.map((child) => (
                          <li key={child.id}>
                            <NavLink
                              to={child.path}
                              onClick={onNavigate}
                              className={({ isActive }) =>
                                `nav-link-item py-2 small ${isActive ? 'active' : ''}`
                              }
                            >
                              <i className={`bi ${child.icon}`} aria-hidden="true" />
                              <span className="text-truncate">{child.label}</span>
                            </NavLink>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </Collapse>
                </li>
              );
            }

            return (
              <li key={item.id}>
                <SidebarTooltip show={collapsed} label={item.label}>
                  <NavLink
                    to={item.path}
                    onClick={onNavigate}
                    aria-label={collapsed ? item.label : undefined}
                    className={({ isActive }) => `nav-link-item ${isActive ? 'active' : ''}`}
                  >
                    <i className={`bi ${item.icon}`} aria-hidden="true" />
                    {!collapsed && <span>{item.label}</span>}
                  </NavLink>
                </SidebarTooltip>
              </li>
            );
          })}

          <li className="mt-2 pt-2 border-top">
            <SidebarTooltip show={collapsed} label="Ganti Kata Sandi">
              <NavLink
                to="/profile/password"
                onClick={onNavigate}
                aria-label={collapsed ? 'Ganti Kata Sandi' : undefined}
                className={({ isActive }) => `nav-link-item ${isActive ? 'active' : ''}`}
              >
                <i className="bi bi-key-fill" aria-hidden="true" />
                {!collapsed && <span>Ganti Kata Sandi</span>}
              </NavLink>
            </SidebarTooltip>
          </li>
        </ul>
      </nav>

      <div className="pt-3 mt-3 border-top">
        <div
          className={`d-flex align-items-center ${
            collapsed ? 'justify-content-center px-0' : 'gap-2 px-2'
          } mb-2`}
        >
          <SidebarTooltip show={collapsed} label={`${user?.name ?? 'Pengguna'} (${roleMeta.label})`}>
            <span
              className="rounded-circle bg-secondary-subtle text-body d-inline-flex align-items-center justify-content-center fw-semibold flex-shrink-0"
              style={{ width: '2.25rem', height: '2.25rem' }}
            >
              {getInitials(user?.name)}
            </span>
          </SidebarTooltip>
          {!collapsed && (
            <div className="small lh-sm text-truncate flex-grow-1">
              <div className="fw-semibold text-truncate">{user?.name ?? 'Pengguna'}</div>
              <div className="text-body-secondary text-truncate">{user?.email}</div>
            </div>
          )}
        </div>

        {!collapsed && (
          <div className="px-2 mb-3 d-flex flex-wrap gap-1">
            <Badge bg={roleMeta.badge}>{roleMeta.label}</Badge>
            <Badge bg="secondary-subtle" text="secondary-emphasis">
              {storageMode === 'local' ? 'Ingat Saya' : 'Tab Terisolasi'}
            </Badge>
          </div>
        )}

        <SidebarTooltip show={collapsed} label="Keluar">
          <Button
            type="button"
            variant="outline-danger"
            size="sm"
            aria-label="Keluar"
            className="w-100 d-inline-flex align-items-center justify-content-center gap-2"
            onClick={logout}
          >
            <i className="bi bi-box-arrow-right" aria-hidden="true" />
            {!collapsed && <span>Keluar</span>}
          </Button>
        </SidebarTooltip>
      </div>
    </div>
  );
}

export default function Sidebar({ showMobile, onCloseMobile, collapsed = false, onExpand }) {
  return (
    <>
      <aside className={`dashboard-sidebar d-none d-lg-block d-print-none ${collapsed ? 'collapsed' : ''}`}>
        <SidebarContent collapsed={collapsed} onExpand={onExpand} />
      </aside>

      <Offcanvas show={showMobile} onHide={onCloseMobile} placement="start" className="d-lg-none">
        <Offcanvas.Header closeButton>
          <Offcanvas.Title className="d-flex align-items-center gap-2">
            <BrandLogo size="sm" decorative />
            <span>Menu Navigasi</span>
          </Offcanvas.Title>
        </Offcanvas.Header>
        <Offcanvas.Body className="p-0">
          <SidebarContent onNavigate={onCloseMobile} />
        </Offcanvas.Body>
      </Offcanvas>
    </>
  );
}
