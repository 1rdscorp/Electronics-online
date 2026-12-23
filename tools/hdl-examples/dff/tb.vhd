-- Testbench with a clock generator and checks
library ieee;
use ieee.std_logic_1164.all;

entity dff_tb is
end entity dff_tb;

architecture sim of dff_tb is
  signal clk     : std_logic := '0';
  signal rst, d  : std_logic := '0';
  signal q       : std_logic;
  signal running : boolean := true;
begin
  dut: entity work.dff
    port map (clk => clk, rst => rst, d => d, q => q);

  -- 100 MHz clock: 5 ns low, 5 ns high, rising at 5, 15, 25 ns
  clk <= not clk after 5 ns when running else '0';

  -- inputs change only on multiples of 10 ns, between rising edges
  stimulus: process
  begin
    rst <= '1'; d <= '1';
    wait for 20 ns;
    assert q = '0' report "FAIL: reset did not clear q"
      severity error;
    rst <= '0';
    wait for 10 ns;
    assert q = '1' report "FAIL: q did not copy d = 1"
      severity error;
    d <= '0';
    wait for 10 ns;
    assert q = '0' report "FAIL: q did not copy d = 0"
      severity error;
    d <= '1';
    wait for 10 ns;
    rst <= '1';
    wait for 10 ns;
    assert q = '0' report "FAIL: reset did not clear q"
      severity error;
    rst <= '0';
    wait for 20 ns;
    report "DFF test finished";
    running <= false;   -- stop the clock: the run ends
    wait;
  end process;
end architecture sim;
