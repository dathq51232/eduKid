import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FlatCompat } from '@eslint/eslintrc';

const compat = new FlatCompat({
  baseDirectory: dirname(fileURLToPath(import.meta.url)),
});

const eslintConfig = [
  ...compat.extends('next/core-web-vitals', 'next/typescript'),
  { ignores: ['.next/**', 'node_modules/**', 'next-env.d.ts'] },
  // Hiệu năng (docs/QUY-TAC-HIEU-NANG.md): trang học sinh + thanh điều hướng dùng chung phải nhẹ.
  // Ở đây KHÔNG import tĩnh thư viện nặng — dùng `await import(...)` đúng lúc cần.
  {
    files: [
      'src/app/lam-bai/**', 'src/app/chon-bai/**', 'src/app/ket-qua/**',
      'src/components/learn/**', 'src/components/questions/**', 'src/components/brand/**', 'src/components/navigation/**',
    ],
    rules: {
      '@typescript-eslint/no-restricted-imports': ['error', {
        paths: [
          { name: '@/lib/supabase/client', allowTypeImports: true, message: 'Trang học sinh: tải Supabase khi cần bằng `await import("@/lib/supabase/client")` (kèm hasSessionCookie()) — ~65 KB.' },
          { name: '@/lib/content', allowTypeImports: true, message: 'Nạp cả 5 khối (>1 MB). Dùng loadGrade() ở src/lib/grade-loader.ts.' },
          { name: 'three', allowTypeImports: true, message: 'three.js (~150 KB) chỉ dùng trong trang 3D, tải bằng import().' },
        ],
      }],
    },
  },
];

export default eslintConfig;
