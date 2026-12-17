import { Button, Layout, Menu, Space, Typography } from 'antd'
import type { MenuProps } from 'antd'
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/useAuth.ts'
import { loginPathFor } from '../utils/redirect.ts'

const menuItems: MenuProps['items'] = [
  { key: 'posts', label: <Link to="/">Posts</Link> },
  { key: 'tags', label: <Link to="/tags">Tags</Link> },
  { key: 'users', label: <Link to="/users">Users</Link> },
]

/** Which menu item matches the current path (none for sign-in, register and 404). */
function selectedKey(pathname: string): string[] {
  if (pathname === '/' || pathname.startsWith('/posts')) {
    return ['posts']
  }
  if (pathname.startsWith('/tags')) {
    return ['tags']
  }
  if (pathname.startsWith('/users')) {
    return ['users']
  }
  return []
}

/**
 * Where the Sign in button goes: the sign-in page, which brings the user
 * back to this page afterwards. On the sign-in and register pages there is
 * no page to come back to, so it is plain /login.
 */
function signInPathFrom(pathname: string, search: string): string {
  if (pathname === '/login' || pathname === '/register') {
    return '/login'
  }
  return loginPathFor(pathname + search)
}

export default function AppLayout() {
  const { pathname, search } = useLocation()
  const navigate = useNavigate()
  const { user, signOut } = useAuth()

  function handleSignOut() {
    signOut()
    navigate('/')
  }

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Layout.Header style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
        <Link to="/">
          <Typography.Text strong style={{ color: '#fff', fontSize: 18 }}>
            DevNotes
          </Typography.Text>
        </Link>
        <Menu
          theme="dark"
          mode="horizontal"
          items={menuItems}
          selectedKeys={selectedKey(pathname)}
          style={{ flex: 1, minWidth: 0 }}
        />
        {user ? (
          <Space>
            <Typography.Text style={{ color: '#fff' }}>{user.username}</Typography.Text>
            <Button onClick={handleSignOut}>Sign out</Button>
          </Space>
        ) : (
          <Space>
            <Button onClick={() => navigate(signInPathFrom(pathname, search))}>Sign in</Button>
            <Button type="primary" onClick={() => navigate('/register')}>
              Register
            </Button>
          </Space>
        )}
      </Layout.Header>
      <Layout.Content style={{ padding: 24, maxWidth: 960, width: '100%', margin: '0 auto' }}>
        <Outlet />
      </Layout.Content>
    </Layout>
  )
}
