import type { ReactNode } from 'react'
import { Box, type BoxProps } from '@chakra-ui/react'
import { motion } from 'framer-motion'

const MotionBox = motion.create(Box)

interface GlassCardProps extends Omit<BoxProps, 'transition' | 'onDrag' | 'onDragStart' | 'onDragEnd' | 'onAnimationStart'> {
  children: ReactNode
}

export function GlassCard({ children, ...rest }: GlassCardProps) {
  return (
    <MotionBox
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ scale: 1.02, y: -5 }}
      p="6"
      rounded="2xl"
      bg="whiteAlpha.300"
      backdropFilter="blur(16px)"
      borderWidth="1px"
      borderColor="whiteAlpha.400"
      shadow="xl"
      {...rest}
    >
      {children}
    </MotionBox>
  )
}
