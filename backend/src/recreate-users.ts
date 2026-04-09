import prisma from './lib/prisma';
import bcrypt from 'bcryptjs';

async function recreateUsers() {
  try {
    // Deletar todos os usuários
    const deleted = await prisma.user.deleteMany({});
    console.log(`Deletados ${deleted.count} usuários antigos`);

    // Criar novo admin
    const adminPassword = await bcrypt.hash('admin123', 10);
    const admin = await prisma.user.create({
      data: {
        email: 'admin@example.com',
        password: adminPassword,
        name: 'Admin User',
        role: 'admin',
      },
    });
    console.log('✅ Admin criado:', admin.email);

    // Criar editor
    const editorPassword = await bcrypt.hash('editor123', 10);
    const editor = await prisma.user.create({
      data: {
        email: 'editor@example.com',
        password: editorPassword,
        name: 'Editor User',
        role: 'editor',
      },
    });
    console.log('✅ Editor criado:', editor.email);

    // Criar member
    const memberPassword = await bcrypt.hash('member123', 10);
    const member = await prisma.user.create({
      data: {
        email: 'member@example.com',
        password: memberPassword,
        name: 'Member User',
        role: 'member',
      },
    });
    console.log('✅ Member criado:', member.email);

    // Verificar
    const users = await prisma.user.findMany({
      select: { id: true, email: true, role: true },
    });
    console.log('\nUsuários no banco:', users);

  } catch (error) {
    console.error('Erro:', error);
  } finally {
    await prisma.$disconnect();
  }
}

recreateUsers();
