import { Controller, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

import { getApiErrorDetail } from '@/api/errors';
import { ORGANIZATION_ROLES } from '@/api/generated/enum-values';
import { SidebarFormActions, SidebarFormBody, SidebarFormField } from '@/components/modules/shared';
import { Button, Input } from '@/components/ui';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { toast } from '@/hooks';

import { getRoleLabel } from '../config';
import { useAddMember } from '../hooks';
import type { OrganizationMembership } from '../types';

// ═══════════════════════════════════════════════════════════════════════════
// MEMBER EDITOR - Form to add a new member to an organization
// ═══════════════════════════════════════════════════════════════════════════

// Zod messages are i18n keys, rendered through t() at the field — same pattern as
// notes/oos-alert (CONVENTIONS §i18n). The role enum comes from the generated
// ORGANIZATION_ROLES array, never a hardcoded backend-enum union.
const schema = z.object({
  email: z.email('organization.validation.emailInvalid'),
  role: z.enum(ORGANIZATION_ROLES, { message: 'organization.validation.roleRequired' }),
});

type FormData = z.infer<typeof schema>;

interface MemberEditorProps {
  orgId: number;
  onSaved: (member: OrganizationMembership) => void;
  onCancel: () => void;
}

export function MemberEditor({ orgId, onSaved, onCancel }: Readonly<MemberEditorProps>) {
  const { t } = useTranslation();
  const addMember = useAddMember();

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { email: '', role: 'MEMBER' },
  });

  const onSubmit = async (data: FormData) => {
    try {
      const result = await addMember.mutateAsync({
        orgId,
        data: { email: data.email, role: data.role },
      });
      toast({ title: t('organization.memberAdded') });
      onSaved(result);
    } catch (err) {
      toast({ title: getApiErrorDetail(err) ?? t('common.error'), variant: 'destructive' });
    }
  };

  return (
    <form onSubmit={(e) => void handleSubmit(onSubmit)(e)}>
      <SidebarFormBody>
        <SidebarFormField
          label={t('organization.email')}
          error={errors.email?.message ? t(errors.email.message) : undefined}
        >
          <Input {...register('email')} type="email" placeholder={t('organization.memberEmail')} />
        </SidebarFormField>

        <SidebarFormField
          label={t('organization.role')}
          error={errors.role?.message ? t(errors.role.message) : undefined}
        >
          <Controller
            name="role"
            control={control}
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ORGANIZATION_ROLES.map((role) => (
                    <SelectItem key={role} value={role}>
                      {getRoleLabel(role, t)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </SidebarFormField>
      </SidebarFormBody>

      <SidebarFormActions>
        <Button type="button" variant="ghost" onClick={onCancel}>
          {t('common.cancel')}
        </Button>
        <Button type="submit" disabled={addMember.isPending}>
          {t('common.create')}
        </Button>
      </SidebarFormActions>
    </form>
  );
}
