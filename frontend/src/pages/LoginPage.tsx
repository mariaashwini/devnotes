import { useState } from 'react'
import { Alert, App, Button, Card, Form, Input, Typography } from 'antd'
import { useMutation } from '@tanstack/react-query'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { login } from '../api/auth.api.ts'
import { ApiError } from '../api/client.ts'
import { useAuth } from '../auth/useAuth.ts'
import { safeNextPath } from '../utils/redirect.ts'
import { loginPasswordRules, loginUsernameRules } from '../utils/validation.ts'

type LoginValues = { username: string; password: string }

export default function LoginPage() {
  const { signIn } = useAuth()
  const navigate = useNavigate()
  const { notification } = App.useApp()
  const [searchParams] = useSearchParams()
  const next = searchParams.get('next')
  // Shown in an Alert under the button, e.g. "Invalid username or password".
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const loginMutation = useMutation({
    mutationFn: (values: LoginValues) => login(values.username, values.password),
    onSuccess: (response) => {
      signIn(response)
      // Only ever go to a path inside this app (see safeNextPath).
      navigate(safeNextPath(next), { replace: true })
    },
    onError: (error) => {
      if (error instanceof ApiError && error.status === 401) {
        // Same message for a wrong password and an unknown username (FR-2).
        setErrorMessage('Invalid username or password')
      } else if (error instanceof ApiError && error.status === 429) {
        setErrorMessage('Too many attempts. Try again in a minute.')
      } else if (error instanceof ApiError && error.status === 400) {
        setErrorMessage(error.messages.join(' '))
      } else {
        notification.error({ message: 'Something went wrong. Please try again.' })
      }
    },
  })

  function handleSubmit(values: LoginValues) {
    setErrorMessage(null)
    loginMutation.mutate(values)
  }

  let registerLink = '/register'
  if (next) {
    registerLink = `/register?next=${encodeURIComponent(next)}`
  }

  return (
    <Card title="Sign in" style={{ maxWidth: 400, margin: '48px auto' }}>
      <Form<LoginValues> layout="vertical" onFinish={handleSubmit} requiredMark={false}>
        <Form.Item label="Username" name="username" rules={loginUsernameRules}>
          <Input autoComplete="username" autoFocus />
        </Form.Item>
        <Form.Item label="Password" name="password" rules={loginPasswordRules}>
          <Input.Password autoComplete="current-password" />
        </Form.Item>
        <Form.Item>
          <Button type="primary" htmlType="submit" block loading={loginMutation.isPending}>
            Sign in
          </Button>
        </Form.Item>
        {errorMessage && (
          <Form.Item>
            <Alert type="error" showIcon title={errorMessage} />
          </Form.Item>
        )}
      </Form>
      <Typography.Text>
        No account yet? <Link to={registerLink}>Register</Link>
      </Typography.Text>
    </Card>
  )
}
