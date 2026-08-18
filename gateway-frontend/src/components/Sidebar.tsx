import { ThemeToggle } from '@/components/ThemeToggle';
import { useAuth } from '@/lib/auth';

import {
  ArrowLeftRight,
  Code2,
  FileText,
  KeyRound,
  LayoutDashboard,
  Link,
  Link2,
  Link2Icon,
  Link2OffIcon,
  LinkIcon,
  LogOut,
  Terminal,
  TreePine,
  Wallet,
} from 'lucide-react';

import {
  NavLink,
  useNavigate,
} from 'react-router-dom';


// ============================================================
// NAVIGATION TYPES
// ============================================================

interface NavItem {
  to: string;
  label: string;
  icon: React.ComponentType<{
    className?: string;
    style?: React.CSSProperties;
  }>;
  group: string;
}


// ============================================================
// NAVIGATION ITEMS
// ============================================================

const navItems: NavItem[] = [
  {
    to: '/dashboard',
    label: 'Dashboard',
    icon: LayoutDashboard,
    group: 'Overview',
  },

  {
    to: '/dashboard/invoices',
    label: 'Invoices',
    icon: FileText,
    group: 'Overview',
  },

  {
    to: '/dashboard/payment-links',
    label: 'Create Links',
    icon: Link2,
    group: 'Overview',
  },

  {
    to: '/dashboard/your-links',
    label: 'Manage Links',
    icon: Link2,
    group: 'Overview',
  },



  {
    to: '/dashboard/transactions',
    label: 'Transactions',
    icon: ArrowLeftRight,
    group: 'Overview',
  },

  {
    to: '/dashboard/wallets',
    label: 'Wallets',
    icon: Wallet,
    group: 'Overview',
  },

  {
    to: '/dashboard/api-keys',
    label: 'API Keys',
    icon: KeyRound,
    group: 'Overview',
  },

  {
    to: '/dashboard/developers/api-playground',
    label: 'API Playground',
    icon: Terminal,
    group: 'Developers',
  },

  {
    to: '/dashboard/developers/sdk-demo',
    label: 'SDK Demo',
    icon: Code2,
    group: 'Developers',
  },
];


// ============================================================
// SIDEBAR
// ============================================================

export function Sidebar() {
  const { user, logout } = useAuth();

  const navigate = useNavigate();


  // ==========================================================
  // LOGOUT
  // ==========================================================

  const handleLogout = async () => {
    try {
      // AuthContext already calls:
      // authApi.logout()
      //
      // So DO NOT call authApi.logout() again here.
      await logout();
    } finally {
      // Always go back to landing page.
      navigate('/', {
        replace: true,
      });
    }
  };


  // ==========================================================
  // USER INITIALS
  // ==========================================================

  const initials =
    user?.businessName
      ?.slice(0, 2)
      .toUpperCase() || 'ND';


  // ==========================================================
  // GROUPS
  // ==========================================================

  const groups = [
    ...new Set(
      navItems.map(
        (item) => item.group
      )
    ),
  ];


  // ==========================================================
  // RENDER
  // ==========================================================

  return (
    <aside
      className="
        fixed left-0 top-0 z-30
        flex h-screen w-64
        flex-col border-r
      "
      style={{
        borderColor: 'var(--border-color)',
        background: 'var(--bg-secondary)',
      }}
    >

      {/* ======================================================
          LOGO
      ======================================================= */}

      <div className="flex items-center gap-3 px-6 py-5">

        <div
          className="
            flex h-10 w-10
            items-center justify-center
            rounded-xl
            bg-gradient-to-br
            from-brand-400 to-brand-600
            shadow-lg shadow-brand-500/30
          "
        >
          <TreePine className="h-5 w-5 text-white" />
        </div>

        <div className='cursor-pointer' onClick={() => {

          navigate("/")
        }
        }>
          <h1
            className="text-base font-bold"
            style={{
              color: 'var(--text-primary)',
            }}
          >
            Kipay
            <span className="text-brand-500">
              .xyz
            </span>
          </h1>

          <p
            className="text-xs"
            style={{
              color: 'var(--text-muted)',
            }}
          >
            Merchant Gateway
          </p>
        </div>

      </div>


      {/* ======================================================
          NAVIGATION
      ======================================================= */}

      <nav
        className="
          flex-1
          space-y-4
          overflow-y-auto
          scrollbar-thin
          px-3 py-4
        "
      >

        {groups.map((group) => (

          <div key={group}>

            <p
              className="
                mb-1.5
                px-3
                text-xs
                font-semibold
                uppercase
                tracking-wider
              "
              style={{
                color: 'var(--text-faint)',
              }}
            >
              {group}
            </p>

            <div className="space-y-1">

              {navItems
                .filter(
                  (item) =>
                    item.group === group
                )
                .map((item) => {

                  const Icon = item.icon;

                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={
                        item.to ===
                        '/dashboard'
                      }
                      className={({
                        isActive,
                      }) => `
                        group
                        flex w-full
                        items-center gap-3
                        rounded-lg
                        px-3 py-2.5
                        text-sm font-medium
                        transition-all duration-150

                        ${isActive
                          ? 'bg-brand-500/10 text-brand-500'
                          : 'hover:bg-brand-500/5'
                        }
                      `}
                      style={({
                        isActive,
                      }) =>
                        isActive
                          ? {
                            color:
                              'var(--brand-500)',
                          }
                          : {
                            color:
                              'var(--text-secondary)',
                          }
                      }
                    >
                      {({
                        isActive,
                      }) => (
                        <>
                          <Icon
                            className={`
                              h-5 w-5
                              transition-colors
                              ${isActive
                                ? 'text-brand-500'
                                : ''
                              }
                            `}
                            style={
                              isActive
                                ? {}
                                : {
                                  color:
                                    'var(--text-muted)',
                                }
                            }
                          />

                          <span>
                            {item.label}
                          </span>

                          {isActive && (
                            <span
                              className="
                                ml-auto
                                h-1.5 w-1.5
                                rounded-full
                                bg-brand-500
                              "
                            />
                          )}
                        </>
                      )}
                    </NavLink>
                  );
                })}

            </div>

          </div>

        ))}

      </nav>


      {/* ======================================================
          BOTTOM SECTION
      ======================================================= */}

      <div
        className="
          space-y-2
          border-t
          px-4 py-4
        "
        style={{
          borderColor:
            'var(--border-color)',
        }}
      >

        {/* Theme + Logout */}

        <div className="flex items-center justify-between">

          <ThemeToggle />

          <button
            type="button"
            onClick={handleLogout}
            className="
              inline-flex
              h-9
              items-center
              gap-2
              rounded-lg
              border
              px-3
              text-sm
              font-medium
              transition-all

              hover:border-rose-500/40
              hover:text-rose-500
            "
            style={{
              borderColor:
                'var(--border-color)',
              color:
                'var(--text-secondary)',
            }}
          >
            <LogOut className="h-4 w-4" />

            Logout
          </button>

        </div>


        {/* ====================================================
            USER CARD
        ===================================================== */}

        <div
          className="rounded-lg p-3"
          style={{
            background:
              'var(--bg-tertiary)',
          }}
        >

          <div className="flex items-center gap-3">

            {/* Avatar */}

            <div
              className="
                flex h-9 w-9
                shrink-0
                items-center
                justify-center
                rounded-lg
                bg-brand-500/20
                text-sm
                font-bold
                text-brand-500
              "
            >
              {initials}
            </div>


            {/* User info */}

            <div className="min-w-0 flex-1">

              <p
                className="
                  truncate
                  text-sm
                  font-medium
                "
                style={{
                  color:
                    'var(--text-primary)',
                }}
              >
                {user?.businessName}
              </p>

              <p
                className="
                  truncate
                  text-xs
                "
                style={{
                  color:
                    'var(--text-muted)',
                }}
              >
                {user?.email ||
                 "_"}
              </p>

            </div>

          </div>

        </div>

      </div>

    </aside>
  );
}
