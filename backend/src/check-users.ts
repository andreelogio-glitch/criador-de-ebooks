// Script para verificar usuários no banco
import prisma from './lib/prisma';

async function checkUsers() {
  try {
    const users = await prisma.user.findMany({
      select: { id: true, email: true, name: true, role: true }
    });
    
    console.log('Usuários encontrados:', users.length);
    users.forEach(user => {
      console.log(`- ${user.email} (Role: ${user.role})`);
    });
    
    // Tenta encontrar admin específico
    const admin = await prisma.user.findUnique({
      where: { email: 'admin@example.com' }
    });
    
    if (admin) {
      console.log('\nAdmin encontrado!');
      console.log('Email:', admin.email);
      console.log('Name:', admin.name);
      console.log('Role:', admin.role);
      console.log('Password hash existe:', !!admin.password);
    } else {
      console.log('\nAdmin NAO encontrado!');
    }
    
  } catch (error) {
    console.error('Erro:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkUsers();
