import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View, TextInput, TouchableOpacity } from 'react-native';
import { AppModal, FadeInView, ScalePressable, webTransition } from '../components/animations';
import { useFeedback } from '../components/feedback';
import { MEDIA_ATUAL, MEDIA_ANTIGA, PERIODO_INICIO_MEDIA_ATUAL, notaNecessariaNaFinal } from '../utils/regrasAprovacao';
import { SafeAreaView } from 'react-native-safe-area-context';
import { User, Calculator, X, ChevronDown, BookOpen, Check, RotateCcw, PlusCircle } from 'lucide-react-native'; 
import { useLayout } from '../theme/layout';
import { colors } from '../theme/colors';
import { MenuGrade } from '../components/MenuGrade';
import { BackupCard } from '../components/BackupCard';
import { NuvemCard } from '../components/NuvemCard';
import { ImportarHistoricoCard } from '../components/ImportarHistoricoCard';
import { useDisciplinas } from '../contexts/DisciplinasContext';

interface SettingsScreenProps {
  onNavigateToGrade?: () => void;
}

export function SettingsScreen({ onNavigateToGrade }: SettingsScreenProps) {
  const { isDesktop, isWide, pagePadding } = useLayout();
  const { nomeCurso, setNomeCurso, resetarGrade } = useDisciplinas();
  const { notify, confirm } = useFeedback();

  const [modalVisible, setModalVisible] = useState(false);
  const [tpsl, setTpsl] = useState('');
  
  const [modalCursosVisible, setModalCursosVisible] = useState(false);
  const [cursoTemporario, setCursoTemporario] = useState(nomeCurso);

  // Estados para o curso personalizado
  const [modalNovoCursoVisible, setModalNovoCursoVisible] = useState(false);
  const [nomeNovoCurso, setNomeNovoCurso] = useState('');
  
  const cursosDisponiveis = [
    'Engenharia de Sistemas',
    'Sistemas de Informação',
    'Engenharia Civil',
    'Engenharia Elétrica',
    'Matemática'
  ];

  const salvarNovoCurso = () => {
    if (cursoTemporario === 'Outro') {
      setModalCursosVisible(false);
      setModalNovoCursoVisible(true);
      return;
    }

    if (cursoTemporario !== nomeCurso) {
      setNomeCurso(cursoTemporario);
      if (onNavigateToGrade) onNavigateToGrade();
      notify({ type: 'success', message: `Sua grade foi alterada para ${cursoTemporario}.` });
    }
    setModalCursosVisible(false);
  };

  const confirmarNovoCursoPersonalizado = () => {
    if (nomeNovoCurso.trim().length < 3) {
      notify({ type: 'error', title: 'Nome inválido', message: 'O nome do curso deve ter pelo menos 3 letras.' });
      return;
    }

    setNomeCurso(nomeNovoCurso.trim());
    setModalNovoCursoVisible(false);
    setNomeNovoCurso('');
    
    // Rola a tela para baixo até a área de importação se possível, 
    // ou apenas exibe um aviso orientando o usuário.
    notify({
      type: 'success',
      title: `Curso "${nomeNovoCurso.trim()}" criado!`,
      message: "Agora use 'Importar Grade' em Opções da Grade Curricular para adicionar suas matérias.",
      duration: 6000,
    });
  };

  const confirmarReiniciar = () => {
    resetarGrade();
    if (onNavigateToGrade) onNavigateToGrade();
    notify({ type: 'success', message: 'Grade reiniciada com sucesso!' });
  };

  const handleTpslChange = (text: string) => {
    const formattedText = text.replace(',', '.');
    if (formattedText === '') { setTpsl(''); return; }
    const numericValue = parseFloat(formattedText);
    // Acima da média já está aprovado; não precisa digitar mais que isso
    if (!isNaN(numericValue) && numericValue > MEDIA_ATUAL) {
      setTpsl(String(MEDIA_ATUAL));
    } else {
      setTpsl(formattedText);
    }
  };

  const notaTPSL = parseFloat(tpsl);
  const isValida = !isNaN(notaTPSL);
  // A calculadora é para o semestre em curso, então usa a média vigente
  const notaNecessaria = isValida ? notaNecessariaNaFinal(notaTPSL) : null;
  const atingiuMedia = isValida && notaNecessaria === null;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView 
        style={styles.scrollView}
        contentContainerStyle={[styles.content, { padding: pagePadding, paddingTop: isDesktop ? 28 : 16 }]}
        showsVerticalScrollIndicator={isDesktop}
      >
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Configurações</Text>
          <Text style={styles.headerSubtitle}>Gerencie os dados da sua aplicação</Text>
        </View>

        {/* Em telas largas: coluna 1 = perfil/ferramentas, coluna 2 = dados (backup, importação, grade) */}
        <View style={isWide ? styles.colunas : undefined}>
        <View style={isWide ? styles.coluna : undefined}>
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <User size={20} color={colors.disponivel} />
            <Text style={styles.sectionTitle}>Perfil Acadêmico</Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.label}>Curso Selecionado</Text>
            <TouchableOpacity 
              style={styles.selectInput}
              onPress={() => {
                // Se o curso atual não for um dos padrões, seleciona temporariamente 'Outro'
                setCursoTemporario(cursosDisponiveis.includes(nomeCurso) ? nomeCurso : 'Outro');
                setModalCursosVisible(true);
              }}
              activeOpacity={0.7}
            >
              <Text style={styles.selectText}>{nomeCurso}</Text>
              <ChevronDown size={20} color={colors.textMuted} />
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Calculator size={20} color={colors.cursando} />
            <Text style={styles.sectionTitle}>Ferramentas</Text>
          </View>
          
          <TouchableOpacity 
            style={styles.actionButton}
            onPress={() => setModalVisible(true)}
            activeOpacity={0.7}
          >
            <Text style={styles.actionButtonText}>Calcular Nota da Prova Final</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.resetButton}
            onPress={async () => {
              const ok = await confirm({
                title: 'Reiniciar grade curricular?',
                message: `Todo o seu progresso em ${nomeCurso} será apagado. Se quiser poder voltar atrás, faça um backup antes.`,
                confirmLabel: 'Reiniciar',
                destructive: true,
              });
              if (ok) confirmarReiniciar();
            }}
            activeOpacity={0.7}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <RotateCcw size={18} color={colors.error} />
              <Text style={styles.resetButtonText}>Reiniciar Grade Curricular</Text>
            </View>
          </TouchableOpacity>
        </View>

        </View>
        <View style={isWide ? styles.coluna : undefined}>
        {/* BACKUP COMPLETO DO PROGRESSO */}
        <NuvemCard />
        <BackupCard />

        {/* IMPORTAR HISTÓRICO COLADO DO PORTAL */}
        <ImportarHistoricoCard />

        {/* COMPONENTE DE IMPORTAR/EXPORTAR */}
        <MenuGrade />
        </View>
        </View>

        <View style={styles.aboutContainer}>
          <Text style={styles.aboutTitle}>Sobre o App</Text>
          <Text style={styles.aboutText}>UniGrade v1.4.0</Text>
        </View>
      </ScrollView>

      {/* --- MODAL DA CALCULADORA --- */}
      <AppModal animationType="slide" transparent={true} visible={modalVisible}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Calculadora</Text>
              <TouchableOpacity onPress={() => { setModalVisible(false); setTpsl(''); }}>
                <X size={24} color={colors.text} />
              </TouchableOpacity>
            </View>
            <Text style={styles.label}>Sua nota parcial:</Text>
            <TextInput
              style={styles.input}
              value={tpsl}
              onChangeText={handleTpslChange}
              placeholder="Ex: 45"
              placeholderTextColor={colors.textMuted}
              keyboardType="numeric"
            />
            <Text style={styles.helpText}>
              Média para aprovação: {MEDIA_ATUAL} (desde {PERIODO_INICIO_MEDIA_ATUAL}; antes era {MEDIA_ANTIGA}).
              {'\n'}Média final = (parcial + 2 × prova final) ÷ 3.
            </Text>
            {atingiuMedia && (
              <View style={styles.resultContainer}>
                <Text style={[styles.resultText, { color: colors.concluida, fontWeight: 'bold' }]}>
                  Aprovado por média! 🎉
                </Text>
              </View>
            )}
            {notaNecessaria !== null && !atingiuMedia && (
              <View style={styles.resultContainer}>
                <Text style={styles.resultText}>
                  Você precisa de <Text style={{ color: colors.cursando, fontWeight: 'bold' }}>{notaNecessaria.toFixed(1)}</Text> na Final.
                </Text>
              </View>
            )}
          </View>
        </View>
      </AppModal>

      {/* --- MODAL SELEÇÃO DE CURSOS PRINCIPAL --- */}
      <AppModal animationType="slide" transparent={true} visible={modalCursosVisible}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { minHeight: 400 }]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Selecione seu Curso</Text>
              <TouchableOpacity onPress={() => setModalCursosVisible(false)}>
                <X size={24} color={colors.text} />
              </TouchableOpacity>
            </View>
            <ScrollView showsVerticalScrollIndicator={false}>
              
              {/* Renderiza os cursos padrão */}
              {cursosDisponiveis.map((curso, index) => (
                <TouchableOpacity 
                  key={index}
                  style={[styles.cursoOption, cursoTemporario === curso && styles.cursoOptionSelected]}
                  onPress={() => setCursoTemporario(curso)}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                    <BookOpen size={20} color={cursoTemporario === curso ? colors.disponivel : colors.textMuted} />
                    <Text style={[styles.cursoOptionText, cursoTemporario === curso && { color: colors.disponivel, fontWeight: 'bold' }]}>{curso}</Text>
                  </View>
                  {cursoTemporario === curso && <Check size={20} color={colors.disponivel} />}
                </TouchableOpacity>
              ))}

              {/* Opção para adicionar Outro Curso */}
              <TouchableOpacity 
                style={[styles.cursoOption, cursoTemporario === 'Outro' && styles.cursoOptionSelected, { marginTop: 8, borderStyle: 'dashed' }]}
                onPress={() => setCursoTemporario('Outro')}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <PlusCircle size={20} color={cursoTemporario === 'Outro' ? colors.disponivel : colors.textMuted} />
                  <Text style={[styles.cursoOptionText, cursoTemporario === 'Outro' && { color: colors.disponivel, fontWeight: 'bold' }]}>
                    Adicionar Outro Curso...
                  </Text>
                </View>
                {cursoTemporario === 'Outro' && <Check size={20} color={colors.disponivel} />}
              </TouchableOpacity>

            </ScrollView>
            <View style={styles.modalFooter}>
              <TouchableOpacity 
                style={[styles.confirmButton, cursoTemporario === nomeCurso && { backgroundColor: colors.surfaceLight, borderColor: colors.border }]}
                onPress={salvarNovoCurso}
                disabled={cursoTemporario === nomeCurso}
              >
                <Text style={[styles.confirmButtonText, cursoTemporario === nomeCurso && { color: colors.textMuted }]}>
                  {cursoTemporario === nomeCurso ? 'Feito' : cursoTemporario === 'Outro' ? 'Continuar' : 'Confirmar Alteração'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </AppModal>

      {/* --- MODAL PARA DIGITAR O NOME DO NOVO CURSO --- */}
      <AppModal animationType="fade" transparent={true} visible={modalNovoCursoVisible}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { minHeight: 250 }]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Novo Curso</Text>
              <TouchableOpacity onPress={() => { setModalNovoCursoVisible(false); setNomeNovoCurso(''); }}>
                <X size={24} color={colors.text} />
              </TouchableOpacity>
            </View>
            
            <Text style={styles.label}>Qual é o nome do seu curso?</Text>
            <TextInput
              style={styles.input}
              value={nomeNovoCurso}
              onChangeText={setNomeNovoCurso}
              placeholder="Ex: Medicina, Direito, Letras..."
              placeholderTextColor={colors.textMuted}
              autoFocus={true}
            />
            <Text style={styles.helpText}>
              Este nome ficará salvo. Depois, você precisará importar a sua planilha da grade.
            </Text>

            <View style={styles.modalFooter}>
              <TouchableOpacity 
                style={styles.confirmButton}
                onPress={confirmarNovoCursoPersonalizado}
              >
                <Text style={styles.confirmButtonText}>Criar Curso</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </AppModal>

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  colunas: { flexDirection: 'row', alignItems: 'flex-start', gap: 24 },
  coluna: { flex: 1, minWidth: 0 },
  container: { flex: 1, backgroundColor: colors.background },
  scrollView: { flex: 1 },
  content: { padding: 16, paddingBottom: 40 },
  header: { marginBottom: 24, marginTop: 8 },
  headerTitle: { fontSize: 28, fontWeight: 'bold', color: colors.text },
  headerSubtitle: { fontSize: 14, color: colors.textMuted },
  section: { marginBottom: 24 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  sectionTitle: { fontSize: 16, fontWeight: '600', color: colors.textMuted, textTransform: 'uppercase' },
  card: { backgroundColor: colors.surface, borderRadius: 16, padding: 20, borderWidth: 1, borderColor: colors.border },
  label: { fontSize: 14, color: colors.text, marginBottom: 8, fontWeight: '500' },
  input: { backgroundColor: colors.surfaceLight, borderRadius: 10, padding: 12, color: colors.text, fontSize: 16, borderWidth: 1, borderColor: colors.border },
  selectInput: { backgroundColor: colors.surfaceLight, borderRadius: 10, padding: 16, borderWidth: 1, borderColor: colors.border, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  selectText: { color: colors.text, fontSize: 15, fontWeight: '500' },
  cursoOption: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surfaceLight, marginBottom: 8 },
  cursoOptionSelected: { borderColor: colors.disponivel, backgroundColor: colors.disponivelBg },
  cursoOptionText: { color: colors.text, fontSize: 16 },
  modalFooter: { marginTop: 16, paddingTop: 16, borderTopWidth: 1, borderTopColor: colors.border },
  confirmButton: { backgroundColor: colors.disponivel, paddingVertical: 16, borderRadius: 12, alignItems: 'center', borderWidth: 1, borderColor: colors.disponivel },
  confirmButtonText: { color: colors.onAccent, fontSize: 16, fontWeight: 'bold' },
  aboutContainer: { marginTop: 32, alignItems: 'center', paddingTop: 24, borderTopWidth: 1, borderTopColor: colors.border },
  aboutTitle: { fontSize: 16, fontWeight: '600', color: colors.text, marginBottom: 8 },
  aboutText: { fontSize: 14, color: colors.textMuted },
  actionButton: { backgroundColor: colors.surface, padding: 16, borderRadius: 16, borderWidth: 1, borderColor: colors.border, alignItems: 'center' },
  actionButtonText: { color: colors.text, fontSize: 16, fontWeight: '500' },
  resetButton: { backgroundColor: 'rgba(255, 90, 110, 0.08)', padding: 16, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(255, 90, 110, 0.3)', alignItems: 'center', marginTop: 12 },
  resetButtonText: { color: colors.error, fontSize: 15, fontWeight: '600' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: colors.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, borderColor: colors.border },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 },
  modalTitle: { fontSize: 20, fontWeight: 'bold', color: colors.text },
  resultContainer: { marginTop: 24, padding: 16, backgroundColor: colors.surfaceLight, borderRadius: 12, alignItems: 'center', borderWidth: 1, borderColor: colors.border },
  resultText: { color: colors.text, fontSize: 16, textAlign: 'center' },
  helpText: { fontSize: 12, color: colors.textMuted, marginTop: 10, fontStyle: 'italic' },
});