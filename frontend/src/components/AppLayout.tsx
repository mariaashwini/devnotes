import { Button, Layout, Menu, Space, Typography } from 'antd'
import type { MenuProps } from 'antd'
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'

const menuItems: MenuProps['items'] = [
  { key: 'posts', label: <Link to="/">Posts</Link> },
  { key: 'tags', label: <Link to="/tags">Tags</Link> },
  { key: 'users', label: <Link to="/users">Users</Link> },
]

/** Which menu item matches the current path (none for sign-in, register and 404). */
function selectedKey(pathname: string): string[] {
  if (pathname === '/' || pathname.startsWith('/posts')) return ['posts']
  if (pathname.startsWith('/tags')) return ['tags']
  if (pathname.startsWith('/users')) return ['users']
  return []
}

export default function AppLayout() {
  const { pathname } = useLocation()
  const navigate = useNavigate()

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
        {/* Static for now; sign-in state comes with auth in PR 2. */}
        <Space>
          <Button onClick={() => navigate('/login')}>Sign in</Button>
          <Button type="primary" onClick={() => navigate('/register')}>
            Register
          </Button>
        </Space>
      </Layout.Header>
      <Layout.Content style={{ padding: 24, maxWidth: 960, width: '100%', margin: '0 auto' }}>
        <Outlet />
      </Layout.Content>
    </Layout>
  )
}
