import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import Credentials from 'next-auth/providers/credentials';
import {authenticateAccount,normalizeEmail,validCredentials} from '@/engine/accounts';

export const { handlers, auth } = NextAuth({
  providers: [Google,Credentials({credentials:{email:{label:'Email',type:'email'},password:{label:'Mật khẩu',type:'password'}},async authorize(credentials){const email=normalizeEmail(credentials?.email),password=credentials?.password;if(!validCredentials(email,password))return null;try{return await authenticateAccount(email,password as string)}catch(error){console.error('Authentication unavailable',error);return null}}})],
  session: { strategy: "jwt" },
  callbacks: {
    session({ session, token }) {
      if (session.user && token.sub) session.user.id = token.sub;
      return session;
    },
  },
});
