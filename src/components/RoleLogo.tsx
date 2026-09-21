import React from 'react';
import { SvgImage, Svgs, ms, mvs } from '../helpers';
import { useUserRole } from '../hooks/user/useUserRole';
import { UserRole } from '../types/role';

interface RoleLogoProps {
  role?: UserRole | string;
  width?: number | string;
  height?: number | string;
}

export const RoleLogo: React.FC<RoleLogoProps> = ({
  role: customRole,
  width = ms(135),
  height = mvs(32),
}) => {
  const activeRole = useUserRole();
  const effectiveRole = (customRole ? customRole.toLowerCase() : activeRole) as UserRole;

  const logoSource =
    effectiveRole === 'shipper'
      ? Svgs.logoShipper
      : effectiveRole === 'transporter'
      ? Svgs.logoTransporter
      : Svgs.logo;

  return <SvgImage source={logoSource} width={width} height={height} />;
};

export default RoleLogo;
