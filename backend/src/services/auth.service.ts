import { PrismaClient } from '@prisma/client';
import argon2 from 'argon2';
import { sendResetEmail } from './email.service';
import crypto from 'crypto';

export async function registerUser(prisma: PrismaClient, email: string, password: string, nombre: string) {
  const existingUser = await prisma.user.findUnique({ where: { email } });
  if (existingUser) {
    throw new Error('Email already in use');
  }

  const password_hash = await argon2.hash(password);
  
  const user = await prisma.user.create({
    data: {
      email,
      password_hash,
      nombre,
    }
  });

  await prisma.transactionType.createMany({
    data: [
      { user_id: user.id, nombre: 'Ingreso Normal', tipo: 'ingreso', schema_json: {} },
      { user_id: user.id, nombre: 'Gasto Normal', tipo: 'gasto', schema_json: {} },
      { user_id: user.id, nombre: 'Abono Préstamo', tipo: 'prestamo', schema_json: {} },
      { user_id: user.id, nombre: 'Depósito a Ahorro', tipo: 'ahorro', schema_json: {} }
    ]
  });

  return user;
}

export async function loginUser(prisma: PrismaClient, email: string, password: string) {
  const user = await prisma.user.findUnique({ where: { email } });
  
  if (!user || !user.password_hash) {
    return null; // Usuario no existe o se registró solo con Google
  }

  const isValid = await argon2.verify(user.password_hash, password);
  if (!isValid) {
    return null;
  }

  return user;
}

export async function generateResetToken(prisma: PrismaClient, email: string) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    return; // Silencioso si no existe
  }

  if (!user.password_hash) {
    // Usuario sin contraseña registrada
    return; 
  }

  const token = crypto.randomUUID();
  const expires_at = new Date();
  expires_at.setMinutes(expires_at.getMinutes() + 30); // 30 min expiración

  await prisma.passwordResetToken.create({
    data: {
      user_id: user.id,
      token,
      expires_at
    }
  });

  // Enviar email
  const resetLink = `${process.env.FRONTEND_URL || 'http://localhost:5173'}/reset-password?token=${token}`;
  await sendResetEmail(user.email, resetLink);
}

export async function resetPassword(prisma: PrismaClient, token: string, newPassword: string) {
  const resetToken = await prisma.passwordResetToken.findUnique({ where: { token } });

  if (!resetToken || resetToken.used || resetToken.expires_at < new Date()) {
    throw new Error('Invalid or expired token');
  }

  const password_hash = await argon2.hash(newPassword);

  // Transacción: actualiza contraseña e invalida token
  await prisma.$transaction([
    prisma.user.update({
      where: { id: resetToken.user_id },
      data: { password_hash }
    }),
    prisma.passwordResetToken.update({
      where: { id: resetToken.id },
      data: { used: true }
    })
  ]);
}
