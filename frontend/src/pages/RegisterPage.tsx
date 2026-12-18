import { useState } from 'react'
import { Alert, App, Button, Card, Form, Input, Typography } from 'antd'
import type { FormInstance } from 'antd'
import { useMutation } from '@tanstack/react-query'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { register } from '../api/auth.api.ts'
import { ApiError } from '../api/client.ts'
import { useAuth } from '../auth/useAuth.ts'
import { safeNextPath } from '../utils/redirect.ts'
import { registerPasswordRules, registerUsernameRules } from '../utils/validation.ts'

type RegisterValues = { username: string; password: string }

/**
 * Puts the server's 400 messages under the field they belong to. The
 * backend's messages start with the field name ("Username must…",
 * "Password must…"). Returns any message that matches no field.
 */
function showFieldErrors(form: FormInstance<RegisterValues>, messages: string[]): string[] {
  const usernameErrors: string[] = []
  const passwordErrors: string[] = []
  const otherErrors: string[] = []

  for (const message of messages) {
    if (message.startsWith('Username')) {
      usernameErrors.push(message)
    } else if (message.startsWith('Password')) {
      passwordErrors.push(message)
    } else {
      otherErrors.push(message)
    }
  }

  if (usernameErrors.length > 0) {
    form.setFields([{ name: 'username', errors: usernameErrors }])
  }
  if (passwordErrors.length > 0) {
    form.setFields([{ name: 'password', errors: passwordErrors }])
  }
  return otherErrors
}

export default function RegisterPage() {
  const [form] = Form.useForm<RegisterValues>()
  const { signIn } = useAuth()
  const navigate = useNavigate()
  const { notification } = App.useApp()
  const [searchParams] = useSearchParams()
  const next = searchParams.get('next')
  // Shown in an Alert under the button, for errors that belong to no field.
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const registerMutation = useMutation({
    mutationFn: (values: RegisterValues) => register(values.username, values.password),
    onSuccess: (response) => {
      // Registering also signs the user in (FR-1).
      signIn(response)
      // Only ever go to a path inside this app (see safeNextPath).
      navigate(safeNextPath(next), { replace: true })
    },
    onError: (error) => {
      if (error instanceof ApiError && error.status === 409) {
        form.setFields([{ name: 'username', errors: ['Username already taken'] }])
      } else if (error instanceof ApiError && error.status === 400) {
        const otherErrors = showFieldErrors(form, error.messages)
        if (otherErrors.length > 0) {
          setErrorMessage(otherErrors.join(' '))
        }
      } else if (error instanceof ApiError && error.status === 429) {
        setErrorMessage('Too many attempts. Try again in a minute.')
      } else {
        notification.error({ message: 'Something went wrong. Please try again.' })
      }
    },
  })

  function handleSubmit(values: RegisterValues) {
    setErrorMessage(null)
    registerMutation.mutate(values)
  }

  let loginLink = '/login'
  if (next) {
    loginLink = `/login?next=${encodeURIComponent(next)}`
  }

  return (
    <Card title="Register" style={{ maxWidth: 400, margin: '48px auto' }}>
      <Form<RegisterValues>
        form={form}
        layout="vertical"
        onFinish={handleSubmit}
        requiredMark={false}
      >
        <Form.Item
          label="Username"
          name="username"
          rules={registerUsernameRules}
          extra="3–30 letters, numbers or underscores. Saved in lowercase."
        >
          <Input autoComplete="username" autoFocus />
        </Form.Item>
        <Form.Item
          label="Password"
          name="password"
          rules={registerPasswordRules}
          extra="8–72 characters."
        >
          <Input.Password autoComplete="new-password" />
        </Form.Item>
        <Form.Item>
          <Button type="primary" htmlType="submit" block loading={registerMutation.isPending}>
            Register
          </Button>
        </Form.Item>
        {errorMessage && (
          <Form.Item>
            <Alert type="error" showIcon title={errorMessage} />
          </Form.Item>
        )}
      </Form>
      <Typography.Text>
        Already have an account? <Link to={loginLink}>Sign in</Link>
      </Typography.Text>
    </Card>
  )
}
