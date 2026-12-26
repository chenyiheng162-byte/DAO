import sys
p='src/QuestVoteEnforcer.sol'; s=open('../qve.orig').read()
# run from contracts/ after: cp src/QuestVoteEnforcer.sol ../qve.orig   then: python3 mutations.py <name> && forge test --match-path test/QuestVoteEnforcer.t.sol
muts={
 'I1-no-consume':('            _consumeCheckedLink(terms_.manager);\n',''),
 'H1-record-ignores-redeemer-and-vote':('$.checkedLink[msg.sender][_delegator] = _checkedVote();','$.checkedLink[msg.sender][_delegator] = bytes32(uint256(1));'),
 'no-afterHook-clear':('        delete _getStorage().checkedLink[msg.sender][_delegator];\n','        _delegator;\n'),
 'snapshot-not-checked':('snapshot_ && i_ < depth_\n','false && i_ < depth_\n'),
 'hop-admin-not-checked':('        if (!$.admins[_admin]) revert NotAnAdmin(_admin);\n',''),
 'depth-not-checked':('if (depth_ > _terms.maxDepth) revert','if (false) revert'),
}
a,b=muts[sys.argv[1]]
assert s.count(a)==1,(sys.argv[1],s.count(a))
s=s.replace(a,b)
if sys.argv[1]=='H1-record-ignores-redeemer-and-vote':
    s=s.replace('if (checked_[_delegationAccount] != _checkedVote()) revert','if (checked_[_delegationAccount] != bytes32(uint256(1))) revert')
open(p,'w').write(s)
