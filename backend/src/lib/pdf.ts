import PDFDocument from 'pdfkit';
import { Squad, Task } from '@prisma/client';

interface SquadWithTasks extends Squad {
  tasks: Task[];
}

export const generateSquadPDF = (squad: SquadWithTasks): Promise<Buffer> => {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'A4',
      margin: 40,
    });

    const buffers: Buffer[] = [];

    doc.on('data', (chunk: Buffer) => buffers.push(chunk));
    doc.on('end', () => {
      resolve(Buffer.concat(buffers));
    });
    doc.on('error', reject);

    // Header
    doc.fontSize(24).font('Helvetica-Bold').text('Relatório de Squad', {
      align: 'center',
    });

    doc.moveDown(0.5);
    doc.fontSize(12).font('Helvetica').text(`Gerado em: ${new Date().toLocaleDateString('pt-BR')}`, {
      align: 'center',
    });

    doc.moveTo(50, doc.y).lineTo(550, doc.y).stroke();
    doc.moveDown(1);

    // Squad Info
    doc.fontSize(14).font('Helvetica-Bold').text('Informações do Squad', {
      underline: true,
    });

    doc.moveDown(0.5);
    doc.fontSize(11).font('Helvetica');

    const statusText = squad.status === 'ativo' ? '🟢 Ativo' : squad.status === 'pendente' ? '🟡 Pendente' : '🔴 Inativo';

    doc.text(`Nome: ${squad.name}`);
    doc.text(`Status: ${statusText}`);
    doc.text(`Progresso: ${squad.progress}%`);
    doc.text(`Data de Criação: ${new Date(squad.createdAt).toLocaleDateString('pt-BR')}`);

    // Progress Bar Visual
    doc.moveDown(0.5);
    const barWidth = 400;
    const progressWidth = (squad.progress / 100) * barWidth;

    doc.rect(50, doc.y, barWidth, 20).stroke();
    if (progressWidth > 0) {
      doc.rect(50, doc.y - 20, progressWidth, 20).fill('#3b82f6');
    }
    doc.fontSize(10).text(`${squad.progress}%`, 460, doc.y - 15);

    doc.moveDown(1.5);

    // Tasks Section
    if (squad.tasks && squad.tasks.length > 0) {
      doc.fontSize(14).font('Helvetica-Bold').text('Tarefas', {
        underline: true,
      });

      doc.moveDown(0.5);

      // Table header
      const tableTop = doc.y;
      const col1 = 50;
      const col2 = 150;
      const col3 = 350;
      const col4 = 450;

      doc.fontSize(10).font('Helvetica-Bold');
      doc.text('ID', col1, tableTop);
      doc.text('Título', col2, tableTop);
      doc.text('Status', col3, tableTop);
      doc.text('Data Criação', col4, tableTop);

      doc.moveTo(50, tableTop + 18).lineTo(550, tableTop + 18).stroke();

      // Table rows
      doc.fontSize(9).font('Helvetica');
      let currentY = tableTop + 25;

      squad.tasks.forEach((task) => {
        if (currentY > 700) {
          doc.addPage();
          currentY = 40;
        }

        const statusIcon =
          task.status === 'concluído'
            ? '✅'
            : task.status === 'em progresso'
              ? '⏳'
              : task.status === 'aguardando'
                ? '⏸️'
                : '❓';

        doc.text(`${task.id}`, col1, currentY);
        doc.text(task.title.substring(0, 30), col2, currentY);
        doc.text(`${statusIcon} ${task.status}`, col3, currentY);
        doc.text(new Date(task.createdAt).toLocaleDateString('pt-BR'), col4, currentY);

        currentY += 20;
      });

      // Summary
      doc.moveDown(1);
      const completed = squad.tasks.filter((t) => t.status === 'concluído').length;
      const inProgress = squad.tasks.filter((t) => t.status === 'em progresso').length;
      const pending = squad.tasks.filter((t) => t.status === 'aguardando').length;

      doc.fontSize(10).font('Helvetica-Bold').text('Resumo de Tarefas:', {});
      doc.fontSize(9).font('Helvetica');
      doc.text(`✅ Concluídas: ${completed}`);
      doc.text(`⏳ Em Progresso: ${inProgress}`);
      doc.text(`⏸️  Aguardando: ${pending}`);
    } else {
      doc.fontSize(11).text('Nenhuma tarefa associada a este squad', {
        align: 'center',
      });
    }

    // Footer
    doc.fontSize(8).text('© 2026 Criador de Ebooks - Sistema de Automação', 50, doc.page.height - 30, {
      align: 'center',
    });

    doc.end();
  });
};
