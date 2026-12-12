import { useEffect, useState } from 'react'
import { Alert, Box, Button, Flex, Image, Spinner } from '@chakra-ui/react'
import { fetchFormQr } from '../../services/formService'

export function QRCodePanel({ formId, slug }: { formId: number; slug: string }) {
  const [src, setSrc] = useState<string | null>(null)
  const [error, setError] = useState(false)

  useEffect(() => {
    let revoked = false
    let objectUrl: string | null = null
    fetchFormQr(formId, 'png')
      .then((blob) => {
        if (revoked) return
        objectUrl = URL.createObjectURL(blob)
        setSrc(objectUrl)
      })
      .catch(() => {
        if (!revoked) setError(true)
      })
    return () => {
      revoked = true
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [formId])

  const download = async (format: 'png' | 'svg') => {
    try {
      const blob = await fetchFormQr(formId, format)
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${slug}-qr.${format}`
      a.click()
      URL.revokeObjectURL(url)
    } catch {
      setError(true)
    }
  }

  return (
    <Flex direction="column" align="center" gap="4">
      <Flex boxSize="56" align="center" justify="center" bg="white" rounded="lg" p="2">
        {error ? (
          <Alert.Root status="error">
            <Alert.Indicator />
            <Alert.Title>QR code unavailable</Alert.Title>
          </Alert.Root>
        ) : src ? (
          <Image src={src} alt="QR code for form link" boxSize="full" objectFit="contain" />
        ) : (
          <Box>
            <Spinner />
          </Box>
        )}
      </Flex>
      <Flex gap="2" wrap="wrap" justify="center">
        <Button onClick={() => download('png')} disabled={!src}>
          Download PNG
        </Button>
        <Button variant="outline" onClick={() => download('svg')} disabled={!src}>
          Download SVG
        </Button>
      </Flex>
    </Flex>
  )
}
