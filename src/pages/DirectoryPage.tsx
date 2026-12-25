import { Grid, List, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { MemberAvatar, MemberCard } from '../components/MemberCard';
import type { Member } from '../types';

interface DirectoryPageProps {
  variant: 'core' | 'sub' | 'students';
  members: Member[];
  onOpenMember: (member: Member) => void;
}

export function DirectoryPage({ variant, members, onOpenMember }: DirectoryPageProps) {
  const [search, setSearch] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  const meta = {
    core: {
      title: 'Core Committee',
      subtitle: 'The stewardship circle guiding Al-Misbah Friends through vision, discipline, and care.',
      placeholder: 'Search core members by name or Ad. No...',
    },
    sub: {
      title: 'Sub Committee',
      subtitle: 'Twenty coordinators turning ideas into gatherings, journals, service drives, and memories.',
      placeholder: 'Search sub committee by name or Ad. No...',
    },
    students: {
      title: 'Students Directory',
      subtitle: 'Meet every voice and scholar of the AL-Misbah Friends cohort.',
      placeholder: 'Search students by name or Ad. No...',
    },
  }[variant];

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return members;
    return members.filter(
      (m) =>
        m.name.toLowerCase().includes(q) ||
        m.adNo.toLowerCase().includes(q) ||
        m.role.toLowerCase().includes(q) ||
        m.address.toLowerCase().includes(q)
    );
  }, [members, search]);

  return (
    <div className="space-y-8 pb-12">
      {/* Editorial Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 border-b border-[#E5E2DA] dark:border-[#22302C] pb-6">
        <div className="max-w-2xl">
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#141A18] dark:text-[#F2F4F2] tracking-tight">
            {meta.title}
          </h1>
          <p className="text-sm text-[#5D6964] dark:text-[#96A6A0] mt-1.5 leading-relaxed">
            {meta.subtitle}
          </p>
        </div>
        <div className="text-xs font-mono tabular-nums text-[#6B7772] dark:text-[#92A39C]">
          Showing {filtered.length} of {members.length}
        </div>
      </div>

      {/* Clean Search Bar (NO "All Academic / Events / etc." pills, NO "All Expertise / Skills" filter!) */}
      {(variant === 'sub' || variant === 'students') && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#7C8882] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={meta.placeholder}
              className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl bg-white dark:bg-[#121A18] border border-[#E5E2DA] dark:border-[#22302C] text-[#141A18] dark:text-[#F2F4F2] placeholder:text-[#8A9690] focus:outline-none focus:ring-2 focus:ring-[var(--accent-border)]"
            />
          </div>

          {variant === 'students' && (
            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#ECE9E2] dark:bg-[#16211E] self-start">
              <button
                onClick={() => setViewMode('grid')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                  viewMode === 'grid'
                    ? 'bg-white dark:bg-[#0F1715] text-[#141A18] dark:text-[#F2F4F2]'
                    : 'text-[#5D6964] dark:text-[#92A39C] hover:text-[#141A18] dark:hover:text-white'
                }`}
              >
                <Grid className="w-3.5 h-3.5" />
                <span>Grid</span>
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                  viewMode === 'list'
                    ? 'bg-white dark:bg-[#0F1715] text-[#141A18] dark:text-[#F2F4F2]'
                    : 'text-[#5D6964] dark:text-[#92A39C] hover:text-[#141A18] dark:hover:text-white'
                }`}
              >
                <List className="w-3.5 h-3.5" />
                <span>List</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* Results */}
      {filtered.length === 0 ? (
        <div className="bg-white dark:bg-[#121A18] border border-[#E5E2DA] dark:border-[#22302C] rounded-2xl p-12 text-center">
          <p className="text-sm text-[#5D6964] dark:text-[#96A6A0] mb-3">
            No profiles matched “{search}”.
          </p>
          <button
            onClick={() => setSearch('')}
            className="text-xs font-medium text-[var(--accent-bright)] hover:underline cursor-pointer"
          >
            Clear search
          </button>
        </div>
      ) : variant === 'students' && viewMode === 'list' ? (
        <div className="bg-white dark:bg-[#121A18] border border-[#E5E2DA] dark:border-[#22302C] rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E5E2DA] dark:border-[#22302C] text-xs font-medium text-[#6B7772] dark:text-[#8E9E97]">
                  <th className="py-3.5 px-5">Student</th>
                  <th className="py-3.5 px-4">Ad. No.</th>
                  <th className="py-3.5 px-4">Address</th>
                  <th className="py-3.5 px-5">Expertise / Skills</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFECE5] dark:divide-[#1E2B27]">
                {filtered.map((member) => (
                  <tr
                    key={member.id}
                    onClick={() => onOpenMember(member)}
                    className="hover:bg-[#F7F5F0] dark:hover:bg-[#16211E] transition-colors cursor-pointer"
                  >
                    <td className="py-3 px-5">
                      <div className="flex items-center gap-3">
                        <MemberAvatar
                          name={member.name}
                          avatarUrl={member.avatarUrl}
                          sizeClass="w-9 h-9"
                          textClass="text-xs"
                        />
                        <span className="font-medium text-sm text-[#141A18] dark:text-[#F2F4F2]">
                          {member.name}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono text-xs tabular-nums text-[#5D6964] dark:text-[#96A6A0] whitespace-nowrap">
                      {member.adNo}
                    </td>
                    <td className="py-3 px-4 text-xs text-[#5D6964] dark:text-[#96A6A0]">
                      {member.address}
                    </td>
                    <td className="py-3 px-5 text-xs text-[#4F5B56] dark:text-[#A3B0AA]">
                      {member.expertise}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div
          className={`grid gap-5 ${
            variant === 'core'
              ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-4'
              : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'
          }`}
        >
          {filtered.map((member) => (
            <MemberCard
              key={member.id}
              member={member}
              accentVariant={variant === 'students' ? 'student' : variant}
              onSelect={onOpenMember}
            />
          ))}
        </div>
      )}
    </div>
  );
}
