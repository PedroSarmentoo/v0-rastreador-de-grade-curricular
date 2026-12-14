import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Animated } from 'react-native';
import { ScalePressable, usePopOnChange, webTransition } from './animations';
import { CheckSquare, PlaySquare, Square, Lock, GitBranch, ClipboardList, BookOpen } from 'lucide-react-native';
import { Disciplina } from '../types';
import { colors } from '../theme/colors';
import { useDisciplinas } from '../contexts/DisciplinasContext';

import { AproveitamentoModal } from './modals/AproveitamentoModal';
import { NotasParciaisModal } from './modals/NotasParciaisModal';
import { GraduationCap, Calculator } from 'lucide-react-native';

interface Props {
  disciplina: Disciplina;
}

export function DisciplinaCard({ disciplina }: Props) {
  const { toggleDisciplina, disciplinas, avaliacoes } = useDisciplinas();
  const [aproveitamentoVisible, setAproveitamentoVisible] = useState(false);
  const [parciaisVisible, setParciaisVisible] = useState(false);
  const { id, nome, status, preRequisitos, notaFinal, reprovacoes, cargaHoraria } = disciplina;
  const cardPop = usePopOnChange(status, 1.025);
  const iconPop = usePopOnChange(status, 1.35);



  const getCardStyle = () => {
    switch (status) {
      case 'concluida':
        return {
          backgroundColor: colors.concluidaBg,
          borderColor: colors.concluidaBorder,
        };
      case 'cursando':
        return {
          backgroundColor: colors.cursandoBg,
          borderColor: colors.cursandoBorder,
        };
      case 'disponivel':
        return {
          backgroundColor: colors.disponivelBg,
          borderColor: colors.disponivelBorder,
        };
      default:
        return {
          backgroundColor: colors.bloqueadaBg,
          borderColor: colors.bloqueadaBorder,
        };
    }
  };

  const getIconComponent = () => {
    switch (status) {
      case 'concluida':
        return CheckSquare;
      case 'cursando':
        return PlaySquare;
      case 'disponivel':
        return Square;
      default:
        return Lock;
    }
  };

  const getIconColor = () => {
    switch (status) {
      case 'concluida':
        return colors.concluida;
      case 'cursando':
        return colors.cursando;
      case 'disponivel':
        return colors.disponivel;
      default:
        return colors.bloqueada;
    }
  };

  const getPreRequisitosNomes = () => {
    if (preRequisitos.length === 0) return null;
    
    const nomes = preRequisitos
      .map((preReqId) => disciplinas.find((d) => d.id === preReqId)?.nome)
      .filter(Boolean)
      .join(', ');
    
    return nomes;
  };

  const preReqNomes = getPreRequisitosNomes();
  
  const StatusIcon = getIconComponent();

  return (
    <>
      <ScalePressable
        onPress={() => toggleDisciplina(id)}
        pressedScale={0.97}
        extraScale={cardPop}
        hoverStyle={{ borderColor: getIconColor(), boxShadow: '0px 10px 28px rgba(0, 0, 0, 0.4)' }}
        accessibilityRole="button"
        accessibilityLabel={`${nome}, ${status}`}
        style={[styles.card, getCardStyle(), webTransition('background-color, border-color, color, opacity, box-shadow')]}
      >
        <View style={styles.header}>
        <Animated.View style={{ transform: [{ scale: iconPop }] }}>
          <StatusIcon size={22} color={getIconColor()} />
        </Animated.View>
        <Text 
          style={[
            styles.nome,
            status === 'concluida' && styles.nomeRiscado,
            status === 'bloqueada' && styles.nomeBloqueado,
          ]}
          numberOfLines={2}
        >
          {nome}
        </Text>
      </View>
      
      {preReqNomes && (
        <View style={styles.preRequisitos}>
          <GitBranch size={12} color={colors.textMuted} />
          <Text style={styles.preRequisitosText} numberOfLines={1}>
            {preReqNomes}
          </Text>
        </View>
      )}

      <View style={styles.footerContainer}>
        <View style={styles.statusBadge}>
          <Text style={[styles.statusText, { color: getIconColor() }]}>
            {status === 'concluida' ? 'Concluída' : status === 'cursando' ? 'Cursando' : status === 'disponivel' ? 'Disponível' : 'Não tem os pré-requisitos'}
          </Text>
          {cargaHoraria && (
            <Text style={styles.cargaHorariaText}>{cargaHoraria}h</Text>
          )}
        </View>

        {status !== 'bloqueada' && (
          <View style={styles.actionsContainer}>
            {status === 'cursando' && (
              <TouchableOpacity
                style={styles.actionButton}
                accessibilityRole="button"
                accessibilityLabel={`Notas parciais de ${nome}`}
                onPress={(e) => {
                  e.stopPropagation();
                  setParciaisVisible(true);
                }}
              >
                <Calculator size={16} color={getIconColor()} />
                {(avaliacoes[id]?.length ?? 0) > 0 && (
                  <View style={styles.badgeProvas}>
                    <Text style={styles.badgeProvasText}>{avaliacoes[id].length}</Text>
                  </View>
                )}
              </TouchableOpacity>
            )}
            <TouchableOpacity 
              style={styles.actionButton}
              accessibilityRole="button"
              accessibilityLabel={`Notas e aproveitamento de ${nome}`}
              onPress={(e) => {
                e.stopPropagation();
                setAproveitamentoVisible(true);
              }}
            >
              <GraduationCap size={16} color={getIconColor()} />
              {((reprovacoes && reprovacoes.length > 0) || notaFinal !== undefined) && (
                <View style={styles.badgeAproveitamento}>
                  <CheckSquare size={10} color={colors.background} />
                </View>
              )}
            </TouchableOpacity>


          </View>
        )}
      </View>
      </ScalePressable>



      <NotasParciaisModal
        visible={parciaisVisible}
        disciplina={disciplina}
        onClose={() => setParciaisVisible(false)}
      />
      <AproveitamentoModal
        visible={aproveitamentoVisible}
        disciplina={disciplina}
        onClose={() => setAproveitamentoVisible(false)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  card: { flex: 1, padding: 14, borderRadius: 12, borderWidth: 1, minHeight: 110 },
  header: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginBottom: 8 },
  nome: { flex: 1, fontSize: 14, fontWeight: '600', color: colors.text, lineHeight: 20 },
  nomeRiscado: { textDecorationLine: 'line-through', opacity: 0.8 },
  nomeBloqueado: { opacity: 0.5 },
  preRequisitos: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 'auto', marginBottom: 8 },
  preRequisitosText: { flex: 1, fontSize: 12, color: colors.textMuted },
  footerContainer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: 'auto' },
  statusBadge: {},
  statusText: { fontSize: 12, fontWeight: '500', textTransform: 'uppercase', letterSpacing: 0.5 },
  cargaHorariaText: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  actionsContainer: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  actionButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 6, paddingHorizontal: 8, borderRadius: 8, backgroundColor: colors.surfaceHover, minWidth: 32, minHeight: 32 },
  badgeProvas: { position: 'absolute', top: -6, right: -6, backgroundColor: colors.primary, borderRadius: 10, width: 16, height: 16, alignItems: 'center', justifyContent: 'center' },
  badgeAproveitamento: { position: 'absolute', top: -4, right: -4, backgroundColor: colors.primary, borderRadius: 8, padding: 2 },
  badgeProvasText: { color: colors.background, fontSize: 9, fontWeight: 'bold' }
});
