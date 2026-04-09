import prisma from './prisma';

const defaultTemplates = [
  {
    name: 'Transcrição e Edição',
    description: 'Template para transcrever e editar áudio em texto',
    icon: '🎙️',
    category: 'áudio',
    tasks: [
      { title: 'Gravar áudio', status: 'aguardando' },
      { title: 'Transcrever áudio', status: 'aguardando' },
      { title: 'Editar transcrição', status: 'aguardando' },
      { title: 'Revisar e finalizar', status: 'aguardando' },
    ],
  },
  {
    name: 'Design de Capa Premium',
    description: 'Processo completo para criar capas profissionais',
    icon: '🎨',
    category: 'design',
    tasks: [
      { title: 'Pesquisar referências', status: 'aguardando' },
      { title: 'Criar esboço inicial', status: 'aguardando' },
      { title: 'Design em alta resolução', status: 'aguardando' },
      { title: 'Revisar e ajustes finais', status: 'aguardando' },
      { title: 'Exportar em múltiplos formatos', status: 'aguardando' },
    ],
  },
  {
    name: 'Geração de Conteúdo',
    description: 'Pipeline para gerar e revisar conteúdo',
    icon: '✍️',
    category: 'conteúdo',
    tasks: [
      { title: 'Definir estrutura do conteúdo', status: 'aguardando' },
      { title: 'Gerar primeiro rascunho', status: 'aguardando' },
      { title: 'Revisão de qualidade', status: 'aguardando' },
      { title: 'SEO optimization', status: 'aguardando' },
      { title: 'Formatação final', status: 'aguardando' },
    ],
  },
  {
    name: 'Publicação e Marketing',
    description: 'Preparar ebook para publicação',
    icon: '📢',
    category: 'marketing',
    tasks: [
      { title: 'Preparar metadados', status: 'aguardando' },
      { title: 'Criar descrição de venda', status: 'aguardando' },
      { title: 'Configurar plataforma de publicação', status: 'aguardando' },
      { title: 'Lançar campanha marketing', status: 'aguardando' },
      { title: 'Monitorar vendas e feedback', status: 'aguardando' },
    ],
  },
  {
    name: 'Revisão e QA',
    description: 'Processos de qualidade e testes',
    icon: '✅',
    category: 'qualidade',
    tasks: [
      { title: 'Revisão ortográfica', status: 'aguardando' },
      { title: 'Verificação de links', status: 'aguardando' },
      { title: 'Teste de compatibilidade', status: 'aguardando' },
      { title: 'Aprovação final', status: 'aguardando' },
    ],
  },
  {
    name: 'Projeto Rápido',
    description: 'Template mínimo para projetos simples',
    icon: '⚡',
    category: 'rápido',
    tasks: [
      { title: 'Planejar', status: 'aguardando' },
      { title: 'Executar', status: 'aguardando' },
      { title: 'Entregar', status: 'aguardando' },
    ],
  },
];

export async function seedTemplates() {
  try {
    // Check if templates already exist
    const existingTemplates = await prisma.template.count();
    
    if (existingTemplates > 0) {
      console.log('✅ Templates já existem no banco de dados');
      return;
    }

    // Create default templates
    for (const template of defaultTemplates) {
      await prisma.template.create({
        data: {
          name: template.name,
          description: template.description,
          icon: template.icon,
          category: template.category,
          tasks: JSON.stringify(template.tasks),
        },
      });
    }

    console.log(`✅ ${defaultTemplates.length} templates criados com sucesso`);
  } catch (error) {
    console.error('❌ Erro ao criar templates:', error);
  }
}

export async function seedUsers() {
  try {
    const userCount = await prisma.user.count();
    if (userCount > 0) {
      console.log('✅ Usuários já existem no banco de dados');
      return;
    }

    const bcrypt = require('bcryptjs');
    const hashedPassword = await bcrypt.hash('admin123', 10);

    await prisma.user.create({
      data: {
        email: 'admin@example.com',
        password: hashedPassword,
        name: 'Admin User',
        role: 'admin',
      },
    });

    const editorPassword = await bcrypt.hash('editor123', 10);
    await prisma.user.create({
      data: {
        email: 'editor@example.com',
        password: editorPassword,
        name: 'Editor User',
        role: 'editor',
      },
    });

    const memberPassword = await bcrypt.hash('member123', 10);
    await prisma.user.create({
      data: {
        email: 'member@example.com',
        password: memberPassword,
        name: 'Member User',
        role: 'member',
      },
    });

    console.log('✅ 3 usuários padrão criados com sucesso');
  } catch (error) {
    console.error('❌ Erro ao criar usuários:', error);
  }
}
