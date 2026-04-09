import prisma from '../src/lib/prisma';

async function main() {
  console.log('🌱 Seeding database...');

  // Limpar dados existentes
  await prisma.task.deleteMany();
  await prisma.squad.deleteMany();
  await prisma.skill.deleteMany();

  // Criar skills
  const skills = await Promise.all([
    prisma.skill.create({
      data: {
        id: 'ui-ux-pro-max',
        name: 'UI/UX Pro Max',
        description: 'Sugestões de melhoria de UI/UX',
        installed: true,
      },
    }),
    prisma.skill.create({
      data: {
        id: 'aiosx-core',
        name: 'AIOs Core',
        description: 'Núcleo de automações essenciais',
        installed: true,
      },
    }),
    prisma.skill.create({
      data: {
        id: 'get-shit-done',
        name: 'Get Shit Done',
        description: 'Productivity skill para conclusão de tarefas',
        installed: true,
      },
    }),
    prisma.skill.create({
      data: {
        id: 'transcription',
        name: 'Transcription',
        description: 'Transcrição automática de áudio/vídeo',
        installed: true,
      },
    }),
  ]);

  // Criar squads
  const squads = await Promise.all([
    prisma.squad.create({
      data: {
        name: 'Gerador de Conteúdo',
        status: 'ativo',
        progress: 65,
      },
    }),
    prisma.squad.create({
      data: {
        name: 'Transcrição de Áudios',
        status: 'inativo',
        progress: 0,
      },
    }),
    prisma.squad.create({
      data: {
        name: 'Design de Capas',
        status: 'ativo',
        progress: 42,
      },
    }),
    prisma.squad.create({
      data: {
        name: 'Revisão e QA',
        status: 'pendente',
        progress: 28,
      },
    }),
  ]);

  // Criar tasks
  await Promise.all([
    prisma.task.create({
      data: {
        title: 'Gerar capítulo 5 do ebook',
        squadId: squads[0].id,
        status: 'em progresso',
      },
    }),
    prisma.task.create({
      data: {
        title: 'Revisar conteúdo visual',
        squadId: squads[2].id,
        status: 'em progresso',
      },
    }),
    prisma.task.create({
      data: {
        title: 'Processar áudio da aula 3',
        squadId: squads[1].id,
        status: 'aguardando',
      },
    }),
    prisma.task.create({
      data: {
        title: 'Gerar design de capa',
        squadId: squads[2].id,
        status: 'concluído',
      },
    }),
  ]);

  console.log('✅ Database seeded successfully!');
  console.log(`   - ${skills.length} skills created`);
  console.log(`   - ${squads.length} squads created`);
}

main()
  .catch((e) => {
    console.error('❌ Error seeding database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
