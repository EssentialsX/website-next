'use client';

import { useEffect, useState } from 'react';

export type MavenChannel = 'releases' | 'snapshots';

const FALLBACK_VERSIONS: Record<MavenChannel, string> = {
  releases: '2.21.2',
  snapshots: '2.22.1-SNAPSHOT',
};

const METADATA_TAGS: Record<MavenChannel, string[]> = {
  releases: ['release', 'latest'],
  snapshots: ['latest', 'release'],
};

const repoUrl = (channel: MavenChannel) =>
  `https://repo.essentialsx.net/${channel}/`;

const versionRequests: Partial<Record<MavenChannel, Promise<string | null>>> =
  {};

function fetchLatestVersion(channel: MavenChannel): Promise<string | null> {
  versionRequests[channel] ??= fetch(
    `${repoUrl(channel)}net/essentialsx/EssentialsX/maven-metadata.xml`,
  )
    .then(res => (res.ok ? res.text() : Promise.reject(res.status)))
    .then(xml => {
      const doc = new DOMParser().parseFromString(xml, 'text/xml');
      for (const tag of METADATA_TAGS[channel]) {
        const value = doc.querySelector(`versioning > ${tag}`)?.textContent;
        if (value?.trim()) return value.trim();
      }
      return null;
    })
    .catch(e => {
      console.error(`Failed to load EssentialsX ${channel} version`, e);
      return null;
    });

  return versionRequests[channel];
}

export function useMavenVersion(channel: MavenChannel) {
  const [version, setVersion] = useState(FALLBACK_VERSIONS[channel]);

  useEffect(() => {
    let active = true;
    void fetchLatestVersion(channel).then(latest => {
      if (active && latest) setVersion(latest);
    });
    return () => {
      active = false;
    };
  }, [channel]);

  return version;
}

export function MavenVersion({ channel }: { channel: MavenChannel }) {
  return <>{useMavenVersion(channel)}</>;
}

export function MavenSnippet({ channel }: { channel: MavenChannel }) {
  const version = useMavenVersion(channel);
  return (
    <pre>
      <code className='language-xml'>
        {`<dependencies>
    ...
    <dependency>
        <groupId>net.essentialsx</groupId>
        <artifactId>EssentialsX</artifactId>
        <version>${version}</version>
        <scope>provided</scope>
    </dependency>
</dependencies>`}
      </code>
    </pre>
  );
}

export function GradleSnippet({ channel }: { channel: MavenChannel }) {
  const version = useMavenVersion(channel);
  return (
    <pre>
      <code className='language-groovy'>
        {`dependencies {
    ...
    compileOnly 'net.essentialsx:EssentialsX:${version}'
}`}
      </code>
    </pre>
  );
}
