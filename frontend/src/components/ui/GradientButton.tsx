import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { chakra } from '@chakra-ui/react'
import { motion } from 'framer-motion'

const MotionButton = motion.create(chakra.button)

interface GradientButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onDrag' | 'onDragStart' | 'onDragEnd' | 'onAnimationStart'> {
  children: ReactNode
}

export function GradientButton({ children, ...props }: GradientButtonProps) {
  return (
    <MotionButton
      whileHover={{ scale: 1.02, y: -2 }}
      whileTap={{ scale: 0.98 }}
      px="6"
      py="3"
      rounded="full"
      fontWeight="semibold"
      color="white"
      cursor="pointer"
      bgGradient="to-r"
      gradientFrom="purple.500"
      gradientTo="pink.500"
      _hover={{ shadow: 'lg' }}
      _disabled={{ opacity: 0.6, cursor: 'not-allowed' }}
      {...props}
    >
      {children}
    </MotionButton>
  )
}
