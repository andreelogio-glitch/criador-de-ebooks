import axios from 'axios';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

export const downloadSquadPDF = async (squadId: number, squadName: string) => {
  try {
    const response = await axios.get(`${API_BASE_URL}/squads/${squadId}/export-pdf`, {
      responseType: 'blob',
    });

    // Create blob URL
    const url = window.URL.createObjectURL(new Blob([response.data]));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `squad-${squadName.replace(/\s+/g, '-')}.pdf`);
    
    document.body.appendChild(link);
    link.click();
    link.parentNode?.removeChild(link);
    
    window.URL.revokeObjectURL(url);
  } catch (error) {
    console.error('Erro ao baixar PDF:', error);
    throw error;
  }
};
