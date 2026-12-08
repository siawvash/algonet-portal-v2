import React from 'react';
import { ServiceIconKey } from '../../types/portal';
import { cn } from '../../utils/cn';

import airflowIconUrl from '../../assets/icons/dark/airflow.svg?url';
import algoteriaIconUrl from '../../assets/icons/dark/algoteria.svg?url';
import deskIconUrl from '../../assets/icons/dark/desk.svg?url';
import devslotIconUrl from '../../assets/icons/dark/devslot.svg?url';
import generalIconUrl from '../../assets/icons/dark/general.svg?url';
import gitlabIconUrl from '../../assets/icons/dark/gitlab.svg?url';
import headlampIconUrl from '../../assets/icons/dark/headlamp.svg?url';
import jitsiIconUrl from '../../assets/icons/dark/jitsi.svg?url';
import kubeflowIconUrl from '../../assets/icons/dark/kubeflow.svg?url';
import mailIconUrl from '../../assets/icons/dark/mail.svg?url';
import mattermostIconUrl from '../../assets/icons/dark/mattermost.svg?url';
import nextcloudIconUrl from '../../assets/icons/dark/nextcloud.svg?url';
import nexusIconUrl from '../../assets/icons/dark/nexus.svg?url';
import openmetadataIconUrl from '../../assets/icons/dark/openmetadata.svg?url';
import openprojectIconUrl from '../../assets/icons/dark/openproject.svg?url';
import timeIconUrl from '../../assets/icons/dark/time.svg?url';
import wikijsIconUrl from '../../assets/icons/dark/wikijs.svg?url';

interface ServiceIconProps {
  iconKey: ServiceIconKey;
  className?: string;
}

const ICON_SRC: Record<ServiceIconKey, string> = {
  mail: mailIconUrl,
  chat: mattermostIconUrl,
  meet: jitsiIconUrl,
  wiki: wikijsIconUrl,
  pm: openprojectIconUrl,
  time: timeIconUrl,
  desk: deskIconUrl,
  nextcloud: nextcloudIconUrl,
  algoteria: algoteriaIconUrl,
  gitlab: gitlabIconUrl,
  devslot: devslotIconUrl,
  headlamp: headlampIconUrl,
  nexus: nexusIconUrl,
  kubeflow: kubeflowIconUrl,
  airflow: airflowIconUrl,
  openmetadata: openmetadataIconUrl,
};

export const ServiceIcon: React.FC<ServiceIconProps> = ({ iconKey, className }) => {
  const src = ICON_SRC[iconKey] ?? generalIconUrl;
  return (
    <img
      src={src}
      alt=""
      aria-hidden="true"
      draggable={false}
      className={cn(
        'size-5 shrink-0 object-contain select-none pointer-events-none invert opacity-90 dark:invert-0 dark:opacity-100',
        className
      )}
    />
  );
};
