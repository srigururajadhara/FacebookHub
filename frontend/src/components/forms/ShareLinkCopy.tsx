import { useState } from 'react'
import { Button, Code, Flex } from '@chakra-ui/react'
import { publicFormUrl } from '../../services/formService'

export function ShareLinkCopy({ slug }: { slug: string }) {
  const [copied, setCopied] = useState(false)
  const url = publicFormUrl(slug)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  return (
    <Flex gap="2" direction={{ base: 'column', sm: 'row' }} align={{ sm: 'center' }}>
      <Code p="2" rounded="md" flex="1" wordBreak="break-all" data-testid="share-url">
        {url}
      </Code>
      <Button onClick={copy} variant="outline" aria-live="polite">
        {copied ? 'Copied!' : 'Copy link'}
      </Button>
    </Flex>
  )
}
