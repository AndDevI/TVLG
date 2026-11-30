# Changelog

## [0.1.0] — não lançado

Primeira fundação do MVP. **Ainda não testado em TV real.**

### Adicionado
- App webOS empacotado `org.blacktechnologies.jarvisos`: Home com relógio, saudação, orbe CSS/SVG (ECO/Equilibrado/Completo), cartões com estados honestos, fileira de favoritos, telas "Todos os aplicativos" (busca e favoritos) e "Preferências" (tema, horários, efeitos, organizar, diagnóstico).
- Camada webOS sem root: ponte Luna (`PalmServiceBridge`), descoberta em cadeia (`listLaunchPoints` → `getAppLoadStatus` → lista não verificada), lançamento com os códigos de erro da LG traduzidos, adaptador mock sinalizado na tela.
- Build ES5 (Chromium 38) com tema resolvido no build; empacotador `.ipk` reprodutível sem dependências; validador de release; lint de compatibilidade; 62 testes; CI.
- Documentação: ADR-001 (base), ADR-002 (runtime), templates da Fase 0, roteiro de teste na TV, segurança, rollback, integração futura.
