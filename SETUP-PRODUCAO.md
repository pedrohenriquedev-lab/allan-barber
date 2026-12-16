# ALLAN BARBER — configuração para produção

## Frontend
O projeto Vite fica em `frontend/`.
- Build: `npm run build`
- Diretório de saída: `dist`
- Variáveis Vercel: configurar em Production, Preview e Development.

## Variáveis de ambiente
Copiar de `frontend/.env.example`:
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`
- `VITE_WHATSAPP_NUMBER` (somente dígitos, com DDI e DDD; exemplo de formato: 5581999999999)

A chave publishable/anon é própria para o navegador. Nunca colocar `service_role`, secret key ou senha do banco em variáveis `VITE_*`.

## Banco Supabase
1. Abrir o projeto `allan-barber` (ref `oxlbejbnocbvzusycdvy`).
2. No SQL Editor, executar o conteúdo completo de `supabase/schema.sql`.
3. Em API Settings, garantir que o schema `public` esteja exposto à Data API. O SQL também concede os privilégios necessários a `anon` e `authenticated`, com RLS habilitado.
4. Em Authentication > Users, criar o usuário do Allan com o e-mail dele e uma senha forte.
5. Copiar o UUID do usuário e executar no SQL Editor:
   ```sql
   insert into public.admin_users (user_id)
   values ('UUID-REAL-DO-USUARIO-ALLAN')
   on conflict (user_id) do nothing;
   ```
6. Publicar novamente a aplicação após configurar as variáveis na Vercel.

## Agenda
Os horários são liberados manualmente pelo Allan no painel profissional, na aba **Horários**. O cliente só vê os horários que estiverem ativos. A função `create_booking` valida o conflito no banco considerando a duração do serviço, inclusive em reservas simultâneas.

## Conferência antes de abrir ao público
- Testar login do usuário cadastrado como administrador.
- Criar um horário manual e verificar se aparece na página pública.
- Reservar esse horário em um navegador e tentar reservar novamente em outro.
- Confirmar que a segunda tentativa é recusada.
- Atualizar o status de uma reserva e confirmar a persistência após recarregar.
- Conferir o número de WhatsApp configurado e testar o link em celular.
