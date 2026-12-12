import { chakra } from '@chakra-ui/react'
import { getGoogleLoginUrl } from '../../services/authService'

export function GoogleButton({ label = 'Continue with Google' }: { label?: string }) {
  return (
    <chakra.a
      href={getGoogleLoginUrl()}
      display="flex"
      alignItems="center"
      justifyContent="center"
      w="full"
      px="6"
      py="3"
      rounded="full"
      fontWeight="semibold"
      borderWidth="1px"
      borderColor="whiteAlpha.600"
      bg="whiteAlpha.500"
      _hover={{ bg: 'whiteAlpha.700' }}
    >
      {label}
    </chakra.a>
  )
}
