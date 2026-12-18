import { Route, Routes } from 'react-router-dom'
import RequireAuth from './auth/RequireAuth.tsx'
import AppLayout from './components/AppLayout.tsx'
import LoginPage from './pages/LoginPage.tsx'
import NewPostPage from './pages/NewPostPage.tsx'
import NotFoundPage from './pages/NotFoundPage.tsx'
import PostDetailPage from './pages/PostDetailPage.tsx'
import PostListPage from './pages/PostListPage.tsx'
import RegisterPage from './pages/RegisterPage.tsx'
import TagListPage from './pages/TagListPage.tsx'
import TagPostsPage from './pages/TagPostsPage.tsx'
import UserListPage from './pages/UserListPage.tsx'

export default function App() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<PostListPage />} />
        <Route
          path="posts/new"
          element={
            <RequireAuth>
              <NewPostPage />
            </RequireAuth>
          }
        />
        <Route path="posts/:id" element={<PostDetailPage />} />
        <Route path="tags" element={<TagListPage />} />
        <Route path="tags/:name" element={<TagPostsPage />} />
        <Route path="users" element={<UserListPage />} />
        <Route path="login" element={<LoginPage />} />
        <Route path="register" element={<RegisterPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}
